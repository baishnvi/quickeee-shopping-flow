import { Heart, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { useUI } from '../context/UIContext';
import { getProduct } from '../data/products';
import { discountPercent, formatINR } from '../lib/format';
import { Modal } from './Modal';

interface WishlistDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function WishlistDrawer({ open, onClose }: WishlistDrawerProps) {
  const { state, dispatch } = useStore();
  const { openProductPicker } = useUI();
  const { showToast } = useToast();

  const products = state.wishlist
    .map((id) => getProduct(id))
    .filter((product): product is NonNullable<typeof product> => Boolean(product));

  const removeFromWishlist = (productId: string, name: string) => {
    dispatch({ type: 'TOGGLE_WISHLIST', productId });
    showToast(`${name} removed from your wishlist.`);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      labelledBy="wishlist-title"
      className="drawer-panel"
      variant="drawer"
    >
      <header className="drawer-head">
        <div>
          <p className="eyebrow">SAVED FOR LATER</p>
          <h2 id="wishlist-title">
            Your wishlist <span className="count-pill">{products.length}</span>
          </h2>
        </div>
        <button
          type="button"
          className="icon-btn icon-btn--solid"
          aria-label="Close wishlist"
          onClick={onClose}
          data-autofocus
        >
          <X size={20} strokeWidth={2.4} />
        </button>
      </header>

      <div className="drawer-body">
        {products.length === 0 ? (
          <div className="drawer-empty">
            <div className="drawer-empty__art" aria-hidden="true">
              <Heart size={38} strokeWidth={1.8} />
            </div>
            <h3>No favourites yet.</h3>
            <p>
              Tap the heart on anything you love and it will wait for you right here.
            </p>
            <Link to="/#catalogue" className="btn btn--primary" onClick={onClose}>
              <ShoppingBag size={17} /> Browse the goods
            </Link>
          </div>
        ) : (
          <ul className="wishlist">
            {products.map((product) => {
              const off = discountPercent(product.price, product.mrp);
              return (
                <li key={product.id} className="wishlist-item">
                  <div className="wishlist-item__media" style={{ background: product.tint }}>
                    <img src={product.image} alt={product.imageAlt} width={800} height={1000} />
                  </div>
                  <div className="wishlist-item__info">
                    <p className="product-brand">{product.brand}</p>
                    <h3>{product.name}</h3>
                    <p className="wishlist-item__price">
                      <strong>{formatINR(product.price)}</strong>
                      <s>{formatINR(product.mrp)}</s>
                      <span>{off}% off</span>
                    </p>
                    <div className="wishlist-item__actions">
                      <button
                        type="button"
                        className="btn btn--small btn--dark"
                        onClick={() => openProductPicker(product.id)}
                      >
                        <Plus size={15} strokeWidth={2.6} /> Add to bag
                      </button>
                      <button
                        type="button"
                        className="icon-btn icon-btn--quiet"
                        aria-label={`Remove ${product.name} from wishlist`}
                        onClick={() => removeFromWishlist(product.id, product.name)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {products.length > 0 && (
        <footer className="drawer-foot">
          <p>Prices include all taxes. Wishlist stays on this device.</p>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Keep browsing
          </button>
        </footer>
      )}
    </Modal>
  );
}
