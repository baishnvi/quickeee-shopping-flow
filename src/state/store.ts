import { DEFAULT_ADDRESSES, DEFAULT_ADDRESS_ID } from '../data/addresses';
import { getProduct, getVariant } from '../data/products';
import { bankById, upiAppById } from '../lib/payment';
import { MAX_QTY_PER_LINE } from '../lib/pricing';
import type {
  Address,
  BagLine,
  LastPayment,
  Order,
  PaymentMethod,
} from '../types';

export const STORAGE_KEY = 'nimbu.store.v1';

export interface StoreState {
  items: BagLine[];
  couponCode: string | null;
  wishlist: string[];
  addresses: Address[];
  selectedAddressId: string;
  lastPayment: LastPayment | null;
  lastOrder: Order | null;
}

export const initialState: StoreState = {
  items: [],
  couponCode: null,
  wishlist: [],
  addresses: DEFAULT_ADDRESSES,
  selectedAddressId: DEFAULT_ADDRESS_ID,
  lastPayment: null,
  lastOrder: null,
};

export type StoreAction =
  | { type: 'ADD_ITEM'; productId: string; variantId: string; quantity?: number }
  | { type: 'SET_QTY'; productId: string; variantId: string; quantity: number }
  | { type: 'REMOVE_ITEM'; productId: string; variantId: string }
  | { type: 'RESTORE_ITEM'; line: BagLine; index?: number }
  | { type: 'CHANGE_VARIANT'; productId: string; fromVariantId: string; toVariantId: string }
  | { type: 'APPLY_COUPON'; code: string }
  | { type: 'REMOVE_COUPON' }
  | { type: 'TOGGLE_WISHLIST'; productId: string }
  | { type: 'MOVE_TO_WISHLIST'; productId: string; variantId: string }
  | { type: 'SET_SELECTED_ADDRESS'; id: string }
  | { type: 'ADD_ADDRESS'; address: Address }
  | { type: 'PLACE_ORDER'; order: Order; payment: LastPayment };

function clampQty(quantity: number): number {
  const rounded = Math.floor(Number(quantity) || 1);
  return Math.min(MAX_QTY_PER_LINE, Math.max(1, rounded));
}

function isValidLine(line: unknown): line is BagLine {
  if (!line || typeof line !== 'object') return false;
  const candidate = line as Partial<BagLine>;
  if (typeof candidate.productId !== 'string' || typeof candidate.variantId !== 'string') return false;
  const product = getProduct(candidate.productId);
  return Boolean(product && getVariant(product, candidate.variantId));
}

function addLine(items: BagLine[], line: BagLine): BagLine[] {
  const existing = items.find(
    (item) => item.productId === line.productId && item.variantId === line.variantId,
  );
  if (!existing) {
    return [...items, { ...line, quantity: clampQty(line.quantity) }];
  }
  return items.map((item) =>
    item === existing
      ? { ...item, quantity: Math.min(MAX_QTY_PER_LINE, item.quantity + clampQty(line.quantity)) }
      : item,
  );
}

export function storeReducer(state: StoreState, action: StoreAction): StoreState {
  switch (action.type) {
    case 'ADD_ITEM': {
      const product = getProduct(action.productId);
      if (!product || !getVariant(product, action.variantId)) return state;
      return {
        ...state,
        items: addLine(state.items, {
          productId: action.productId,
          variantId: action.variantId,
          quantity: clampQty(action.quantity ?? 1),
        }),
      };
    }

    case 'SET_QTY': {
      const quantity = clampQty(action.quantity);
      return {
        ...state,
        items: state.items.map((item) =>
          item.productId === action.productId && item.variantId === action.variantId
            ? { ...item, quantity }
            : item,
        ),
      };
    }

    case 'REMOVE_ITEM':
      return {
        ...state,
        items: state.items.filter(
          (item) => !(item.productId === action.productId && item.variantId === action.variantId),
        ),
      };

    case 'RESTORE_ITEM': {
      if (!isValidLine(action.line)) return state;
      const line: BagLine = {
        productId: action.line.productId,
        variantId: action.line.variantId,
        quantity: clampQty(action.line.quantity),
      };
      const existingIndex = state.items.findIndex(
        (item) => item.productId === line.productId && item.variantId === line.variantId,
      );
      if (existingIndex !== -1) {
        return {
          ...state,
          items: state.items.map((item, index) =>
            index === existingIndex
              ? { ...item, quantity: Math.min(MAX_QTY_PER_LINE, item.quantity + line.quantity) }
              : item,
          ),
        };
      }
      const items = [...state.items];
      const insertAt =
        typeof action.index === 'number'
          ? Math.max(0, Math.min(action.index, items.length))
          : items.length;
      items.splice(insertAt, 0, line);
      return { ...state, items };
    }

    case 'CHANGE_VARIANT': {
      if (action.fromVariantId === action.toVariantId) return state;
      const product = getProduct(action.productId);
      if (!product || !getVariant(product, action.toVariantId)) return state;
      const source = state.items.find(
        (item) => item.productId === action.productId && item.variantId === action.fromVariantId,
      );
      if (!source) return state;

      const target = state.items.find(
        (item) => item.productId === action.productId && item.variantId === action.toVariantId,
      );
      if (target) {
        return {
          ...state,
          items: state.items
            .filter((item) => item !== source)
            .map((item) =>
              item === target
                ? {
                    ...item,
                    quantity: Math.min(MAX_QTY_PER_LINE, item.quantity + source.quantity),
                  }
                : item,
            ),
        };
      }

      return {
        ...state,
        items: state.items.map((item) =>
          item === source ? { ...item, variantId: action.toVariantId } : item,
        ),
      };
    }

    case 'APPLY_COUPON': {
      const code = action.code.trim().toUpperCase();
      return code ? { ...state, couponCode: code } : state;
    }

    case 'REMOVE_COUPON':
      return state.couponCode === null ? state : { ...state, couponCode: null };

    case 'TOGGLE_WISHLIST': {
      if (!getProduct(action.productId)) return state;
      const exists = state.wishlist.includes(action.productId);
      return {
        ...state,
        wishlist: exists
          ? state.wishlist.filter((id) => id !== action.productId)
          : [...state.wishlist, action.productId],
      };
    }

    case 'MOVE_TO_WISHLIST': {
      const product = getProduct(action.productId);
      if (!product) return state;
      return {
        ...state,
        items: state.items.filter(
          (item) =>
            !(item.productId === action.productId && item.variantId === action.variantId),
        ),
        wishlist: state.wishlist.includes(action.productId)
          ? state.wishlist
          : [...state.wishlist, action.productId],
      };
    }

    case 'SET_SELECTED_ADDRESS':
      return state.addresses.some((address) => address.id === action.id)
        ? { ...state, selectedAddressId: action.id }
        : state;

    case 'ADD_ADDRESS': {
      const address = action.address;
      if (!address?.id || !address.fullName || !address.line1) return state;
      const addresses = [...state.addresses.filter((entry) => entry.id !== address.id), address];
      return { ...state, addresses, selectedAddressId: address.id };
    }

    case 'PLACE_ORDER':
      return {
        ...state,
        lastOrder: action.order,
        lastPayment: action.payment,
        items: [],
        couponCode: null,
      };

    default:
      return state;
  }
}

/* --------------------------- Persistence --------------------------------- */

function sanitizeAddress(raw: unknown): Address | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as Partial<Address>;
  const required = [a.id, a.label, a.fullName, a.phone, a.line1, a.city, a.state, a.pincode];
  if (required.some((value) => typeof value !== 'string' || !value.trim())) return null;
  return {
    id: a.id as string,
    label: a.label as string,
    fullName: a.fullName as string,
    phone: a.phone as string,
    line1: a.line1 as string,
    line2: typeof a.line2 === 'string' ? a.line2 : undefined,
    city: a.city as string,
    state: a.state as string,
    pincode: a.pincode as string,
  };
}

function sanitizeLastPayment(raw: unknown): LastPayment | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Partial<LastPayment>;
  const methods: PaymentMethod[] = ['upi', 'card', 'netbanking', 'cod'];
  if (!value.method || !methods.includes(value.method)) return null;
  if (value.method === 'upi') {
    const app = upiAppById(value.upiApp);
    return app ? { method: 'upi', upiApp: app.id } : { method: 'upi' };
  }
  if (value.method === 'netbanking') {
    const bank = bankById(typeof value.bankId === 'string' ? value.bankId : undefined);
    return bank ? { method: 'netbanking', bankId: bank.id } : { method: 'netbanking' };
  }
  return { method: value.method };
}

function sanitizeOrder(raw: unknown): Order | null {
  if (!raw || typeof raw !== 'object') return null;
  const order = raw as Partial<Order>;
  if (typeof order.id !== 'string' || !order.id) return null;
  if (typeof order.createdAt !== 'string') return null;
  if (typeof order.amountPaid !== 'number' || !Number.isFinite(order.amountPaid)) return null;
  if (!Array.isArray(order.items)) return null;
  if (!order.address || typeof order.address !== 'object') return null;
  if (!order.deliverySlot || typeof order.deliverySlot !== 'object') return null;
  if (typeof order.paymentLabel !== 'string') return null;
  return order as Order;
}

/**
 * Rebuilds state from untrusted JSON. Invalid lines, unknown product IDs and
 * broken shapes are dropped rather than crashing any screen.
 */
export function sanitizeState(raw: unknown): StoreState {
  if (!raw || typeof raw !== 'object') return initialState;
  const data = raw as Partial<StoreState>;

  let items: BagLine[] = [];
  if (Array.isArray(data.items)) {
    for (const entry of data.items) {
      if (!isValidLine(entry)) continue;
      const quantity = Math.min(
        MAX_QTY_PER_LINE,
        Math.max(1, Math.floor(Number((entry as BagLine).quantity) || 1)),
      );
      items = addLine(items, {
        productId: entry.productId,
        variantId: entry.variantId,
        quantity,
      });
    }
  }

  const wishlist = Array.isArray(data.wishlist)
    ? [...new Set(data.wishlist.filter((id): id is string => typeof id === 'string' && Boolean(getProduct(id))))]
    : [];

  const storedAddresses = Array.isArray(data.addresses)
    ? data.addresses.map(sanitizeAddress).filter((a): a is Address => Boolean(a))
    : [];
  const addresses = storedAddresses.length > 0 ? storedAddresses : DEFAULT_ADDRESSES;
  const selectedAddressId = addresses.some((a) => a.id === data.selectedAddressId)
    ? (data.selectedAddressId as string)
    : addresses[0].id;

  const couponCode =
    typeof data.couponCode === 'string' && data.couponCode.trim()
      ? data.couponCode.trim().toUpperCase()
      : null;

  return {
    items,
    couponCode,
    wishlist,
    addresses,
    selectedAddressId,
    lastPayment: sanitizeLastPayment(data.lastPayment),
    lastOrder: sanitizeOrder(data.lastOrder),
  };
}

export function loadStoreState(): StoreState {
  if (typeof window === 'undefined') return initialState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState;
    return sanitizeState(JSON.parse(raw));
  } catch {
    return initialState;
  }
}

export function persistStoreState(state: StoreState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be full or blocked (private mode); the app still works for
    // the current session without persistence.
  }
}
