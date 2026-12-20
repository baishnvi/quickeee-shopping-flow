import { Heart, Plus, Star } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { useUI } from '../context/UIContext';
import { discountPercent, formatINR } from '../lib/format';
import type { Product } from '../types';

interface ProductCardProps {
  product: Product;
  index?: number;
  eager?: boolean;
}

export function ProductCard({ product, index = 0, eager = false }: ProductCardProps) {
  const { state, dispatch } = useStore();
  const { openProductPicker } = useUI();
  const { showToast } = useToast();

  const saved = state.wishlist.includes(product.id);
  const off = discountPercent(product.price, product.mrp);
  const variantCount = product.variants.length;

  const toggleWishlist = () => {
    dispatch({ type: 'TOGGLE_WISHLIST', productId: product.id });
    showToast(
      saved
        ? `${product.name} removed from your wishlist.`
        : `${product.name} saved to your wishlist.`,
      { tone: saved ? 'default' : 'success', duration: 2400 },
    );
  };

  return (
    <article
      className="product-card"
      style={{ '--i': index } as CSSProperties}
      aria-labelledby={`product-${product.id}`}
    >
      <div className="product-media" style={{ background: product.tint }}>
        <img
          className="product-media__img"
          src={product.image}
          alt={product.imageAlt}
          width={800}
          height={1000}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
        />
        {product.hoverImage && (
          <img
            className="product-media__img product-media__img--alt"
            src={product.hoverImage}
            alt=""
            width={800}
            height={1000}
            loading="lazy"
            decoding="async"
            aria-hidden="true"
          />
        )}

        <span className="sticker sticker--tag product-tag">{product.tag}</span>

        <button
          type="button"
          className={`wish-btn${saved ? ' is-saved' : ''}`}
          aria-pressed={saved}
          aria-label={
            saved
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          onClick={toggleWishlist}
        >
          <Heart size={19} strokeWidth={2.2} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>

        <span className="product-rating" aria-label={`Rated ${product.rating} out of 5 from ${product.reviews} reviews`}>
          <Star size={12} strokeWidth={0} fill="currentColor" aria-hidden="true" />
          {product.rating.toFixed(1)}
          <span className="product-rating__count">({product.reviews})</span>
        </span>
      </div>

      <div className="product-info">
        <p className="product-brand">{product.brand}</p>
        <h3 className="product-name" id={`product-${product.id}`}>
          {product.name}
        </h3>

        <div className="product-price-row">
          <span className="price-now">{formatINR(product.price)}</span>
          <s className="price-mrp" aria-label={`MRP ${formatINR(product.mrp)}`}>
            {formatINR(product.mrp)}
          </s>
          <span className="price-off">{off}% off</span>
        </div>

        <button
          type="button"
          className="product-add"
          aria-label={`Add ${product.name} to bag, choose ${product.variantLabel.toLowerCase()}`}
          onClick={() => openProductPicker(product.id)}
        >
          <span>Add to bag</span>
          <span className="product-add__hint">
            {variantCount} {variantCount === 1 ? 'option' : 'options'}
          </span>
          <span className="product-add__icon" aria-hidden="true">
            <Plus size={16} strokeWidth={2.8} />
          </span>
        </button>
      </div>
    </article>
  );
}
