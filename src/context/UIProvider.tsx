import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { VariantPicker } from '../components/VariantPicker';
import { WishlistDrawer } from '../components/WishlistDrawer';
import { UIContext } from './UIContext';

/** Owns global overlays: the variant picker and the wishlist drawer. */
export function UIProvider({ children }: { children: ReactNode }) {
  const [pickerProductId, setPickerProductId] = useState<string | null>(null);
  const [wishlistOpen, setWishlistOpen] = useState(false);

  const openProductPicker = useCallback((productId: string) => {
    setWishlistOpen(false);
    setPickerProductId(productId);
  }, []);

  const openWishlist = useCallback(() => setWishlistOpen(true), []);
  const closeWishlist = useCallback(() => setWishlistOpen(false), []);
  const closeProductPicker = useCallback(() => setPickerProductId(null), []);

  const value = useMemo(
    () => ({ openProductPicker, openWishlist, closeWishlist }),
    [openProductPicker, openWishlist, closeWishlist],
  );

  return (
    <UIContext.Provider value={value}>
      {children}
      <WishlistDrawer open={wishlistOpen} onClose={closeWishlist} />
      <VariantPicker productId={pickerProductId} onClose={closeProductPicker} />
    </UIContext.Provider>
  );
}
