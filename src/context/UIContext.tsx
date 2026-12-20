import { createContext, useContext } from 'react';

export interface UIContextValue {
  openProductPicker: (productId: string) => void;
  openWishlist: () => void;
  closeWishlist: () => void;
}

export const UIContext = createContext<UIContextValue | null>(null);

export function useUI(): UIContextValue {
  const context = useContext(UIContext);
  if (!context) throw new Error('useUI must be used inside UIProvider');
  return context;
}
