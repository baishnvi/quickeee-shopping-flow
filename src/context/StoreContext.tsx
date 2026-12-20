import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react';
import { calculateQuote, type Quote } from '../lib/pricing';
import {
  loadStoreState,
  persistStoreState,
  storeReducer,
  type StoreAction,
  type StoreState,
} from '../state/store';
import type { Address } from '../types';

interface StoreContextValue {
  state: StoreState;
  dispatch: Dispatch<StoreAction>;
  quote: Quote;
  selectedAddress: Address;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(storeReducer, undefined, loadStoreState);

  const quote = useMemo(
    () => calculateQuote(state.items, state.couponCode),
    [state.items, state.couponCode],
  );

  // If the bag changes so an applied coupon no longer qualifies, remove it
  // quietly. Derived totals already ignore it on the very same render.
  useEffect(() => {
    if (state.couponCode && !quote.appliedCoupon) {
      dispatch({ type: 'REMOVE_COUPON' });
    }
  }, [state.couponCode, quote.appliedCoupon]);

  useEffect(() => {
    persistStoreState(state);
  }, [state]);

  const selectedAddress =
    state.addresses.find((address) => address.id === state.selectedAddressId) ?? state.addresses[0];

  const value = useMemo(
    () => ({ state, dispatch, quote, selectedAddress }),
    [state, quote, selectedAddress],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used inside StoreProvider');
  return context;
}
