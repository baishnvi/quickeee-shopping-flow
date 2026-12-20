import { describe, expect, it } from 'vitest';
import { DEFAULT_ADDRESSES } from '../../data/addresses';
import type { Address, Order } from '../../types';
import {
  STORAGE_KEY,
  initialState,
  loadStoreState,
  persistStoreState,
  sanitizeState,
  storeReducer,
  type StoreAction,
  type StoreState,
} from '../store';

const run = (state: StoreState, ...actions: StoreAction[]): StoreState =>
  actions.reduce(storeReducer, state);

const sampleAddress: Address = {
  id: 'addr-test',
  label: 'Work',
  fullName: 'Meera Iyer',
  phone: '9123456780',
  line1: '12, Lake View Road',
  line2: 'Indiranagar',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560038',
};

const sampleOrder: Order = {
  id: 'NIMBU-TEST01',
  createdAt: '2026-12-20T10:00:00.000Z',
  items: [
    {
      productId: 'dhoop-chhaon-candle',
      name: 'Dhoop Chhaon Candle',
      brand: 'Nimbu Studio',
      image: '/images/products/dhoop-candle.webp',
      variantLabel: 'Wild Fig',
      variantId: 'wild-fig',
      quantity: 2,
      unitPrice: 649,
      unitMrp: 899,
      linePrice: 1298,
      lineMrp: 1798,
    },
  ],
  totalItems: 2,
  totalMrp: 1798,
  productDiscount: 500,
  couponCode: 'NIMBU10',
  couponDiscount: 100,
  deliveryFee: 0,
  amountPaid: 1198,
  paymentMethod: 'upi',
  paymentLabel: 'UPI · Google Pay',
  address: DEFAULT_ADDRESSES[0],
  deliverySlot: { date: '2026-12-22', slotId: 'afternoon', slotLabel: '12 PM – 4 PM' },
};

describe('storeReducer — bag', () => {
  it('adds a new line with quantity 1 by default', () => {
    const next = run(initialState, {
      type: 'ADD_ITEM',
      productId: 'dhoop-chhaon-candle',
      variantId: 'wild-fig',
    });
    expect(next.items).toEqual([
      { productId: 'dhoop-chhaon-candle', variantId: 'wild-fig', quantity: 1 },
    ]);
    expect(next).not.toBe(initialState);
  });

  it('increments an existing line instead of duplicating it, capped at 10', () => {
    const added = run(
      initialState,
      { type: 'ADD_ITEM', productId: 'dhoop-chhaon-candle', variantId: 'wild-fig', quantity: 4 },
      { type: 'ADD_ITEM', productId: 'dhoop-chhaon-candle', variantId: 'wild-fig', quantity: 3 },
    );
    expect(added.items).toHaveLength(1);
    expect(added.items[0].quantity).toBe(7);

    const capped = run(added, {
      type: 'ADD_ITEM',
      productId: 'dhoop-chhaon-candle',
      variantId: 'wild-fig',
      quantity: 8,
    });
    expect(capped.items[0].quantity).toBe(10);
  });

  it('keeps different variants of the same product as separate lines', () => {
    const next = run(
      initialState,
      { type: 'ADD_ITEM', productId: 'dhoop-chhaon-candle', variantId: 'wild-fig' },
      { type: 'ADD_ITEM', productId: 'dhoop-chhaon-candle', variantId: 'sandalwood' },
    );
    expect(next.items).toHaveLength(2);
  });

  it('ignores unknown products or variants and clamps bad quantities', () => {
    const ghost = storeReducer(initialState, {
      type: 'ADD_ITEM',
      productId: 'ghost',
      variantId: 'x',
    });
    expect(ghost).toBe(initialState);

    const ghostVariant = storeReducer(initialState, {
      type: 'ADD_ITEM',
      productId: 'dhoop-chhaon-candle',
      variantId: 'ghost',
    });
    expect(ghostVariant).toBe(initialState);

    const clamped = run(
      initialState,
      { type: 'ADD_ITEM', productId: 'dhoop-chhaon-candle', variantId: 'wild-fig', quantity: 50 },
      { type: 'ADD_ITEM', productId: 'tota-ceramic-planter', variantId: 'cream', quantity: 0 },
    );
    expect(clamped.items[0].quantity).toBe(10);
    expect(clamped.items[1].quantity).toBe(1);
  });

  it('updates quantity with clamping', () => {
    const start = run(initialState, {
      type: 'ADD_ITEM',
      productId: 'dhoop-chhaon-candle',
      variantId: 'wild-fig',
    });
    expect(
      run(start, {
        type: 'SET_QTY',
        productId: 'dhoop-chhaon-candle',
        variantId: 'wild-fig',
        quantity: 3,
      }).items[0].quantity,
    ).toBe(3);
    expect(
      run(start, {
        type: 'SET_QTY',
        productId: 'dhoop-chhaon-candle',
        variantId: 'wild-fig',
        quantity: 99,
      }).items[0].quantity,
    ).toBe(10);
    expect(
      run(start, {
        type: 'SET_QTY',
        productId: 'dhoop-chhaon-candle',
        variantId: 'wild-fig',
        quantity: -5,
      }).items[0].quantity,
    ).toBe(1);
  });

  it('removes a line and restores it at its original index', () => {
    const start = run(
      initialState,
      { type: 'ADD_ITEM', productId: 'dhoop-chhaon-candle', variantId: 'wild-fig', quantity: 2 },
      { type: 'ADD_ITEM', productId: 'tota-ceramic-planter', variantId: 'cream' },
      { type: 'ADD_ITEM', productId: 'kalam-journal', variantId: 'dotted' },
    );
    const withoutFirst = run(start, {
      type: 'REMOVE_ITEM',
      productId: 'dhoop-chhaon-candle',
      variantId: 'wild-fig',
    });
    expect(withoutFirst.items).toHaveLength(2);
    expect(withoutFirst.items.map((line) => line.productId)).toEqual([
      'tota-ceramic-planter',
      'kalam-journal',
    ]);

    const restored = run(withoutFirst, {
      type: 'RESTORE_ITEM',
      line: { productId: 'dhoop-chhaon-candle', variantId: 'wild-fig', quantity: 2 },
      index: 0,
    });
    expect(restored.items.map((line) => line.productId)).toEqual([
      'dhoop-chhaon-candle',
      'tota-ceramic-planter',
      'kalam-journal',
    ]);
    expect(restored.items[0].quantity).toBe(2);
  });

  it('merges a restored line that is already back in the bag and ignores invalid restores', () => {
    const start = run(initialState, {
      type: 'ADD_ITEM',
      productId: 'dhoop-chhaon-candle',
      variantId: 'wild-fig',
      quantity: 3,
    });
    const merged = run(start, {
      type: 'RESTORE_ITEM',
      line: { productId: 'dhoop-chhaon-candle', variantId: 'wild-fig', quantity: 9 },
      index: 0,
    });
    expect(merged.items).toHaveLength(1);
    expect(merged.items[0].quantity).toBe(10);

    const invalid = run(start, {
      type: 'RESTORE_ITEM',
      line: { productId: 'ghost', variantId: 'x', quantity: 1 },
    });
    expect(invalid).toBe(start);
  });

  it('changes a variant in place, keeping the quantity', () => {
    const start = run(initialState, {
      type: 'ADD_ITEM',
      productId: 'dhoop-chhaon-candle',
      variantId: 'wild-fig',
      quantity: 2,
    });
    const next = run(start, {
      type: 'CHANGE_VARIANT',
      productId: 'dhoop-chhaon-candle',
      fromVariantId: 'wild-fig',
      toVariantId: 'indian-rose',
    });
    expect(next.items).toEqual([
      { productId: 'dhoop-chhaon-candle', variantId: 'indian-rose', quantity: 2 },
    ]);
  });

  it('merges lines when changing to a variant already in the bag', () => {
    const start = run(
      initialState,
      { type: 'ADD_ITEM', productId: 'dhoop-chhaon-candle', variantId: 'wild-fig', quantity: 2 },
      { type: 'ADD_ITEM', productId: 'dhoop-chhaon-candle', variantId: 'sandalwood', quantity: 3 },
    );
    const next = run(start, {
      type: 'CHANGE_VARIANT',
      productId: 'dhoop-chhaon-candle',
      fromVariantId: 'wild-fig',
      toVariantId: 'sandalwood',
    });
    expect(next.items).toEqual([
      { productId: 'dhoop-chhaon-candle', variantId: 'sandalwood', quantity: 5 },
    ]);
  });

  it('ignores a variant change with the same or an unknown target', () => {
    const start = run(initialState, {
      type: 'ADD_ITEM',
      productId: 'dhoop-chhaon-candle',
      variantId: 'wild-fig',
    });
    expect(
      storeReducer(start, {
        type: 'CHANGE_VARIANT',
        productId: 'dhoop-chhaon-candle',
        fromVariantId: 'wild-fig',
        toVariantId: 'wild-fig',
      }),
    ).toBe(start);
    expect(
      storeReducer(start, {
        type: 'CHANGE_VARIANT',
        productId: 'dhoop-chhaon-candle',
        fromVariantId: 'wild-fig',
        toVariantId: 'ghost',
      }),
    ).toBe(start);
    expect(
      storeReducer(start, {
        type: 'CHANGE_VARIANT',
        productId: 'dhoop-chhaon-candle',
        fromVariantId: 'sandalwood',
        toVariantId: 'indian-rose',
      }),
    ).toBe(start);
  });
});

describe('storeReducer — coupon, wishlist, address and order', () => {
  it('normalizes coupon codes and removes them', () => {
    const applied = storeReducer(initialState, { type: 'APPLY_COUPON', code: '  nimbu10 ' });
    expect(applied.couponCode).toBe('NIMBU10');
    expect(storeReducer(applied, { type: 'REMOVE_COUPON' }).couponCode).toBeNull();
    expect(storeReducer(initialState, { type: 'REMOVE_COUPON' })).toBe(initialState);
    expect(storeReducer(initialState, { type: 'APPLY_COUPON', code: '   ' })).toBe(initialState);
  });

  it('toggles wishlist items and ignores unknown products', () => {
    const added = storeReducer(initialState, { type: 'TOGGLE_WISHLIST', productId: 'kalam-journal' });
    expect(added.wishlist).toEqual(['kalam-journal']);
    const addedAgain = storeReducer(added, { type: 'TOGGLE_WISHLIST', productId: 'tota-ceramic-planter' });
    expect(addedAgain.wishlist).toEqual(['kalam-journal', 'tota-ceramic-planter']);
    expect(storeReducer(addedAgain, { type: 'TOGGLE_WISHLIST', productId: 'kalam-journal' }).wishlist).toEqual([
      'tota-ceramic-planter',
    ]);
    expect(storeReducer(added, { type: 'TOGGLE_WISHLIST', productId: 'ghost' })).toBe(added);
  });

  it('moves a bag line to the wishlist without duplicating saved products', () => {
    const start = run(
      initialState,
      { type: 'ADD_ITEM', productId: 'kalam-journal', variantId: 'dotted' },
      { type: 'ADD_ITEM', productId: 'tota-ceramic-planter', variantId: 'cream', quantity: 2 },
      { type: 'TOGGLE_WISHLIST', productId: 'kalam-journal' },
    );
    const moved = run(start, {
      type: 'MOVE_TO_WISHLIST',
      productId: 'kalam-journal',
      variantId: 'dotted',
    });
    expect(moved.items.map((line) => line.productId)).toEqual(['tota-ceramic-planter']);
    expect(moved.wishlist).toEqual(['kalam-journal']);
  });

  it('selects only existing addresses', () => {
    const next = storeReducer(initialState, { type: 'SET_SELECTED_ADDRESS', id: 'addr-work' });
    expect(next.selectedAddressId).toBe('addr-work');
    expect(storeReducer(initialState, { type: 'SET_SELECTED_ADDRESS', id: 'ghost' })).toBe(
      initialState,
    );
  });

  it('adds an address and selects it, or replaces one with the same id', () => {
    const added = storeReducer(initialState, { type: 'ADD_ADDRESS', address: sampleAddress });
    expect(added.addresses).toHaveLength(DEFAULT_ADDRESSES.length + 1);
    expect(added.selectedAddressId).toBe('addr-test');

    const updatedAddress = { ...sampleAddress, city: 'Mysuru' };
    const updated = storeReducer(added, { type: 'ADD_ADDRESS', address: updatedAddress });
    expect(updated.addresses).toHaveLength(DEFAULT_ADDRESSES.length + 1);
    expect(updated.addresses.find((address) => address.id === 'addr-test')?.city).toBe('Mysuru');

    expect(
      storeReducer(added, { type: 'ADD_ADDRESS', address: { ...sampleAddress, fullName: '' } }),
    ).toBe(added);
  });

  it('places an order: keeps the snapshot, remembers the method and clears bag and coupon', () => {
    const start = run(
      initialState,
      { type: 'ADD_ITEM', productId: 'dhoop-chhaon-candle', variantId: 'wild-fig' },
      { type: 'APPLY_COUPON', code: 'NIMBU10' },
      { type: 'TOGGLE_WISHLIST', productId: 'kalam-journal' },
    );
    const placed = storeReducer(start, {
      type: 'PLACE_ORDER',
      order: sampleOrder,
      payment: { method: 'upi', upiApp: 'gpay' },
    });
    expect(placed.items).toEqual([]);
    expect(placed.couponCode).toBeNull();
    expect(placed.lastOrder).toEqual(sampleOrder);
    expect(placed.lastPayment).toEqual({ method: 'upi', upiApp: 'gpay' });
    expect(placed.wishlist).toEqual(['kalam-journal']);
    expect(placed.addresses).toEqual(DEFAULT_ADDRESSES);
  });
});

describe('sanitizeState — untrusted localStorage', () => {
  it('returns the initial state for non-objects and null', () => {
    expect(sanitizeState(null)).toEqual(initialState);
    expect(sanitizeState('garbage')).toEqual(initialState);
    expect(sanitizeState(42)).toEqual(initialState);
    expect(sanitizeState({})).toEqual(initialState);
  });

  it('drops invalid lines, merges duplicates and clamps quantities', () => {
    const state = sanitizeState({
      items: [
        { productId: 'dhoop-chhaon-candle', variantId: 'wild-fig', quantity: 4 },
        { productId: 'ghost', variantId: 'x', quantity: 1 },
        { productId: 'dhoop-chhaon-candle', variantId: 'ghost', quantity: 1 },
        'nonsense',
        null,
        { productId: 'dhoop-chhaon-candle', variantId: 'wild-fig', quantity: 9 },
        { productId: 'tota-ceramic-planter', variantId: 'cream', quantity: -3 },
        { productId: 'kalam-journal', variantId: 'dotted', quantity: 'lots' },
      ],
    });
    expect(state.items).toEqual([
      { productId: 'dhoop-chhaon-candle', variantId: 'wild-fig', quantity: 10 },
      { productId: 'tota-ceramic-planter', variantId: 'cream', quantity: 1 },
      { productId: 'kalam-journal', variantId: 'dotted', quantity: 1 },
    ]);
  });

  it('treats non-array items as an empty bag', () => {
    expect(sanitizeState({ items: 'oops' }).items).toEqual([]);
  });

  it('keeps only known, unique wishlist IDs', () => {
    const state = sanitizeState({
      wishlist: ['kalam-journal', 'ghost', 'kalam-journal', 42, null, 'tota-ceramic-planter'],
    });
    expect(state.wishlist).toEqual(['kalam-journal', 'tota-ceramic-planter']);
    expect(sanitizeState({ wishlist: 'nope' }).wishlist).toEqual([]);
  });

  it('falls back to default addresses when stored addresses are missing or broken', () => {
    expect(sanitizeState({ addresses: [] }).addresses).toEqual(DEFAULT_ADDRESSES);
    expect(sanitizeState({ addresses: [{ id: 'x' }, null] }).addresses).toEqual(DEFAULT_ADDRESSES);
    expect(
      sanitizeState({ addresses: [{ ...sampleAddress, phone: '' }] }).addresses,
    ).toEqual(DEFAULT_ADDRESSES);
  });

  it('sanitizes valid stored addresses and falls back to the first one when selection is stale', () => {
    const state = sanitizeState({
      addresses: [sampleAddress, { ...sampleAddress, id: 'addr-two', line2: 123 }],
      selectedAddressId: 'ghost',
    });
    expect(state.addresses[0]).toEqual(sampleAddress);
    expect(state.addresses[1].line2).toBeUndefined();
    expect(state.selectedAddressId).toBe('addr-test');

    const selected = sanitizeState({ addresses: [sampleAddress], selectedAddressId: 'addr-test' });
    expect(selected.selectedAddressId).toBe('addr-test');
  });

  it('normalizes the coupon code and drops empty ones', () => {
    expect(sanitizeState({ couponCode: ' nimbu10 ' }).couponCode).toBe('NIMBU10');
    expect(sanitizeState({ couponCode: '   ' }).couponCode).toBeNull();
    expect(sanitizeState({ couponCode: 42 }).couponCode).toBeNull();
  });

  it('sanitizes lastPayment and never restores card or UPI ID values', () => {
    expect(sanitizeState({ lastPayment: { method: 'upi', upiApp: 'phonepe' } }).lastPayment).toEqual({
      method: 'upi',
      upiApp: 'phonepe',
    });
    expect(sanitizeState({ lastPayment: { method: 'upi', upiApp: 'ghost' } }).lastPayment).toEqual({
      method: 'upi',
    });
    expect(
      sanitizeState({
        lastPayment: {
          method: 'upi',
          upiApp: 'gpay',
          upiId: 'aarav@okhdfc',
          card: { number: '4242424242424242', cvv: '123' },
        },
      }).lastPayment,
    ).toEqual({ method: 'upi', upiApp: 'gpay' });
    expect(
      sanitizeState({ lastPayment: { method: 'netbanking', bankId: 'kotak' } }).lastPayment,
    ).toEqual({ method: 'netbanking', bankId: 'kotak' });
    expect(
      sanitizeState({ lastPayment: { method: 'netbanking', bankId: 'ghost' } }).lastPayment,
    ).toEqual({ method: 'netbanking' });
    expect(sanitizeState({ lastPayment: { method: 'card', card: { cvv: '123' } } }).lastPayment).toEqual({
      method: 'card',
    });
    expect(
      sanitizeState({ lastPayment: { method: 'cod', card: { number: '4242' } } }).lastPayment,
    ).toEqual({ method: 'cod' });
    expect(sanitizeState({ lastPayment: { method: 'crypto' } }).lastPayment).toBeNull();
    expect(sanitizeState({ lastPayment: 'cod' }).lastPayment).toBeNull();
  });

  it('keeps a structurally valid lastOrder and drops broken ones', () => {
    expect(sanitizeState({ lastOrder: sampleOrder }).lastOrder).toEqual(sampleOrder);
    expect(sanitizeState({ lastOrder: { ...sampleOrder, id: '' } }).lastOrder).toBeNull();
    expect(sanitizeState({ lastOrder: { ...sampleOrder, amountPaid: 'free' } }).lastOrder).toBeNull();
    expect(sanitizeState({ lastOrder: { ...sampleOrder, items: 'none' } }).lastOrder).toBeNull();
    expect(sanitizeState({ lastOrder: { ...sampleOrder, address: null } }).lastOrder).toBeNull();
    expect(
      sanitizeState({ lastOrder: { ...sampleOrder, paymentLabel: undefined } }).lastOrder,
    ).toBeNull();
    expect(sanitizeState({ lastOrder: 'nope' }).lastOrder).toBeNull();
  });
});

describe('localStorage persistence', () => {
  it('returns the initial state when storage is empty or unreadable', () => {
    expect(loadStoreState()).toEqual(initialState);
    window.localStorage.setItem(STORAGE_KEY, '{broken json');
    expect(loadStoreState()).toEqual(initialState);
  });

  it('round-trips a valid state through localStorage', () => {
    const state = run(
      initialState,
      { type: 'ADD_ITEM', productId: 'dhoop-chhaon-candle', variantId: 'wild-fig', quantity: 2 },
      { type: 'APPLY_COUPON', code: 'NIMBU10' },
      { type: 'TOGGLE_WISHLIST', productId: 'kalam-journal' },
      { type: 'SET_SELECTED_ADDRESS', id: 'addr-work' },
      { type: 'ADD_ADDRESS', address: sampleAddress },
      { type: 'PLACE_ORDER', order: sampleOrder, payment: { method: 'cod' } },
    );
    persistStoreState(state);
    expect(loadStoreState()).toEqual(state);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).lastPayment).toEqual({
      method: 'cod',
    });
  });

  it('sanitizes whatever was stored', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        items: [{ productId: 'ghost', variantId: 'x', quantity: 5 }],
        couponCode: 'nimbu10',
        wishlist: ['kalam-journal', 'ghost'],
        lastPayment: { method: 'upi', upiApp: 'gpay', upiId: 'secret@upi' },
      }),
    );
    const loaded = loadStoreState();
    expect(loaded.items).toEqual([]);
    expect(loaded.wishlist).toEqual(['kalam-journal']);
    expect(loaded.couponCode).toBe('NIMBU10');
    expect(loaded.lastPayment).toEqual({ method: 'upi', upiApp: 'gpay' });
    expect(loaded.addresses).toEqual(DEFAULT_ADDRESSES);
  });

  it('never throws when storage rejects writes', () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    };
    try {
      expect(() => persistStoreState(initialState)).not.toThrow();
    } finally {
      Storage.prototype.setItem = original;
    }
  });
});
