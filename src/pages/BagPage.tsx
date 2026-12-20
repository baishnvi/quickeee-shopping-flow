import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Heart,
  Lock,
  Minus,
  Plus,
  ReceiptText,
  ShoppingBag,
  Sparkles,
  Ticket,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { FlowSteps } from '../components/Layout';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { useUI } from '../context/UIContext';
import { PRODUCTS } from '../data/products';
import { discountPercent, formatINR } from '../lib/format';
import { FREE_DELIVERY_THRESHOLD, MAX_QTY_PER_LINE, calculateQuote } from '../lib/pricing';
import type { BagLine, PricedLine } from '../types';

const BESTSELLERS = PRODUCTS.filter((product) => product.tag === 'Bestseller').slice(0, 4);

export default function BagPage() {
  const { state, dispatch, quote } = useStore();
  const { showToast } = useToast();
  const { openWishlist } = useUI();

  const handleQty = (line: PricedLine, quantity: number) => {
    const couponBefore = quote.appliedCoupon?.code ?? null;
    const nextItems = state.items.map((item) =>
      item.productId === line.product.id && item.variantId === line.variant.id
        ? { ...item, quantity }
        : item,
    );
    dispatch({ type: 'SET_QTY', productId: line.product.id, variantId: line.variant.id, quantity });
    if (couponBefore && !calculateQuote(nextItems, couponBefore).appliedCoupon) {
      showToast(`Coupon ${couponBefore} was removed because this bag no longer meets its minimum.`, {
        tone: 'default',
      });
    }
  };

  const handleChangeVariant = (line: PricedLine, nextVariantId: string) => {
    if (nextVariantId === line.variant.id) return;
    const nextVariant = line.product.variants.find((variant) => variant.id === nextVariantId);
    if (!nextVariant) return;
    const couponBefore = quote.appliedCoupon?.code ?? null;
    const alreadyInBag = state.items.some(
      (item) => item.productId === line.product.id && item.variantId === nextVariantId,
    );
    const nextItems: BagLine[] = state.items.map((item) =>
      item.productId === line.product.id && item.variantId === line.variant.id
        ? { ...item, variantId: nextVariantId }
        : item,
    );
    dispatch({
      type: 'CHANGE_VARIANT',
      productId: line.product.id,
      fromVariantId: line.variant.id,
      toVariantId: nextVariantId,
    });
    if (alreadyInBag) {
      showToast(`Combined with your other ${line.product.name} (${nextVariant.label}) line.`);
    }
    if (couponBefore && !calculateQuote(nextItems, couponBefore).appliedCoupon) {
      showToast(`Coupon ${couponBefore} was removed because this bag no longer meets its minimum.`);
    }
  };

  const handleRemove = (line: PricedLine, index: number) => {
    const removedLine: BagLine = {
      productId: line.product.id,
      variantId: line.variant.id,
      quantity: line.quantity,
    };
    const couponBefore = quote.appliedCoupon?.code ?? null;
    const remainingItems = state.items.filter(
      (item) =>
        !(item.productId === line.product.id && item.variantId === line.variant.id),
    );
    const losesCoupon = Boolean(
      couponBefore && !calculateQuote(remainingItems, couponBefore).appliedCoupon,
    );

    dispatch({
      type: 'REMOVE_ITEM',
      productId: line.product.id,
      variantId: line.variant.id,
    });

    showToast(
      losesCoupon
        ? `Removed ${line.product.name}; coupon ${couponBefore} was removed too.`
        : `Removed ${line.product.name} from your bag.`,
      {
        tone: 'default',
        duration: 6500,
        action: {
          label: 'Undo',
          onClick: () => {
            dispatch({ type: 'RESTORE_ITEM', line: removedLine, index });
            if (couponBefore) {
              dispatch({ type: 'APPLY_COUPON', code: couponBefore });
            }
            showToast(`${line.product.name} is back in your bag.`, { tone: 'success' });
          },
        },
      },
    );
  };

  const handleMoveToWishlist = (line: PricedLine) => {
    dispatch({
      type: 'MOVE_TO_WISHLIST',
      productId: line.product.id,
      variantId: line.variant.id,
    });
    showToast(`Moved ${line.product.name} to your wishlist.`, {
      tone: 'success',
      action: { label: 'View wishlist', onClick: openWishlist },
    });
  };

  const handleRemoveCoupon = () => {
    const code = quote.appliedCoupon?.code;
    dispatch({ type: 'REMOVE_COUPON' });
    if (code) showToast(`Coupon ${code} removed. You can reapply it any time.`);
  };

  /* ------------------------------ Empty bag ------------------------------ */
  if (quote.lines.length === 0) {
    return (
      <div className="page bag-page">
        <div className="container">
          <FlowSteps current="bag" />
          <section className="empty-bag" aria-labelledby="empty-bag-title">
            <div className="empty-bag__art" aria-hidden="true">
              <span className="empty-bag__blob" />
              <svg viewBox="0 0 240 220" className="empty-bag__svg">
                <path
                  d="M78 82c0-26 16-44 42-44s42 18 42 44"
                  fill="none"
                  stroke="#171712"
                  strokeWidth="9"
                  strokeLinecap="round"
                />
                <rect x="52" y="78" width="136" height="122" rx="28" fill="#FFFDF5" stroke="#171712" strokeWidth="5" />
                <path d="M52 120h136" stroke="#171712" strokeWidth="4" strokeDasharray="3 9" strokeLinecap="round" />
                <circle cx="100" cy="145" r="5" fill="#171712" />
                <circle cx="140" cy="145" r="5" fill="#171712" />
                <path d="M108 162c6 7 18 7 24 0" fill="none" stroke="#171712" strokeWidth="4.5" strokeLinecap="round" />
                <circle cx="202" cy="56" r="24" fill="#D7F25B" stroke="#171712" strokeWidth="4" />
                <path d="M202 44v24M190 56h24" stroke="#171712" strokeWidth="4" strokeLinecap="round" />
                <path d="M30 160l10-4M35 177l9 2" stroke="#FF5B22" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </div>

            <p className="eyebrow">YOUR BAG IS A LITTLE LIGHT</p>
            <h1 id="empty-bag-title" className="page-title">
              Nothing in here <em>yet.</em>
            </h1>
            <p className="page-sub">
              Fill it with small-batch finds you'll actually use — and unlock free delivery over
              ₹999 while you're at it.
            </p>
            <div className="empty-bag__actions">
              <Link to="/#catalogue" className="btn btn--primary btn--lg">
                <ShoppingBag size={18} strokeWidth={2.2} /> Start shopping
              </Link>
              <Link to="/coupons" className="btn btn--ghost btn--lg">
                <Ticket size={18} strokeWidth={2.2} /> Peek at coupons
              </Link>
            </div>
          </section>

          <section className="empty-bag__suggestions" aria-label="Popular right now">
            <div className="section-row">
              <div>
                <p className="eyebrow">POPULAR RIGHT NOW</p>
                <h2>Good places to start.</h2>
              </div>
              <Link to="/#catalogue" className="back-link">
                View all 16 <ArrowRight size={16} />
              </Link>
            </div>
            <div className="product-grid product-grid--suggestions">
              {BESTSELLERS.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>
          </section>
        </div>
      </div>
    );
  }

  /* ------------------------------- Full bag ------------------------------ */
  const progress = Math.min(
    100,
    Math.round((Math.max(0, quote.amountBeforeDelivery) / FREE_DELIVERY_THRESHOLD) * 100),
  );
  const appliedCoupon = quote.appliedCoupon;

  return (
    <div className="page bag-page">
      <div className="container">
        <FlowSteps current="bag" />

        <header className="page-head">
          <div>
            <p className="eyebrow">
              YOUR BAG · {quote.totalItems} {quote.totalItems === 1 ? 'ITEM' : 'ITEMS'}
            </p>
            <h1 className="page-title">
              Almost <em>yours.</em>
            </h1>
          </div>
          <Link to="/#catalogue" className="back-link">
            <ArrowLeft size={17} strokeWidth={2.2} /> Continue shopping
          </Link>
        </header>

        <div className="bag-layout">
          <section className="bag-items" aria-label="Items in your bag">
            <div className="bag-items__head">
              <h2>In your bag</h2>
              <span>
                {quote.lineCount} {quote.lineCount === 1 ? 'style' : 'styles'} · {quote.totalItems}{' '}
                {quote.totalItems === 1 ? 'piece' : 'pieces'}
              </span>
            </div>

            <ul className="bag-list">
              {quote.lines.map((line, index) => {
                const { product, variant, quantity } = line;
                const off = discountPercent(line.unitPrice, line.unitMrp);
                return (
                  <li
                    key={`${product.id}-${variant.id}`}
                    className="bag-item"
                    aria-label={`${product.name}, ${variant.label}, quantity ${quantity}`}
                  >
                    <div className="bag-item__media" style={{ background: product.tint }}>
                      <img
                        src={product.image}
                        alt={product.imageAlt}
                        width={800}
                        height={1000}
                        loading="lazy"
                      />
                    </div>

                    <div className="bag-item__main">
                      <div className="bag-item__top">
                        <div className="bag-item__info">
                          <p className="product-brand">
                            {product.brand} <span aria-hidden="true">·</span> {product.category}
                          </p>
                          <h3>{product.name}</h3>

                          <div className="bag-variant">
                            <label htmlFor={`bag-variant-${product.id}`}>
                              {product.variantLabel}
                            </label>
                            <div className="bag-variant__select">
                              <select
                                id={`bag-variant-${product.id}`}
                                value={variant.id}
                                onChange={(event) => handleChangeVariant(line, event.target.value)}
                              >
                                {product.variants.map((option) => (
                                  <option key={option.id} value={option.id}>
                                    {option.label}
                                    {(option.priceDelta ?? 0) > 0
                                      ? ` (+${formatINR(option.priceDelta ?? 0)})`
                                      : ''}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown size={15} strokeWidth={2.4} aria-hidden="true" />
                            </div>
                          </div>
                        </div>

                        <div className="bag-item__price">
                          <div className="bag-item__price-now">
                            <strong>{formatINR(line.unitPrice)}</strong>
                            {quantity > 1 && (
                              <span className="bag-item__line-total">
                                {formatINR(line.linePrice)} total
                              </span>
                            )}
                          </div>
                          <div className="bag-item__price-meta">
                            <s>{formatINR(line.unitMrp)}</s>
                            <em>{off}% off</em>
                          </div>
                        </div>
                      </div>

                      <div className="bag-item__bottom">
                        <div className="bag-item__qty">
                          <div
                            className="stepper"
                            role="group"
                            aria-label={`Quantity for ${product.name}`}
                          >
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${product.name}`}
                              disabled={quantity <= 1}
                              onClick={() => handleQty(line, quantity - 1)}
                            >
                              <Minus size={16} strokeWidth={2.6} />
                            </button>
                            <output aria-live="polite">{quantity}</output>
                            <button
                              type="button"
                              aria-label={`Increase quantity of ${product.name}`}
                              disabled={quantity >= MAX_QTY_PER_LINE}
                              onClick={() => handleQty(line, quantity + 1)}
                            >
                              <Plus size={16} strokeWidth={2.6} />
                            </button>
                          </div>
                          {quantity >= MAX_QTY_PER_LINE && (
                            <span className="bag-item__max">Max {MAX_QTY_PER_LINE} per item</span>
                          )}
                        </div>

                        <div className="bag-item__actions">
                          <button
                            type="button"
                            className="text-btn"
                            onClick={() => handleMoveToWishlist(line)}
                          >
                            <Heart size={15} strokeWidth={2.2} /> Move to wishlist
                          </button>
                          <button
                            type="button"
                            className="text-btn text-btn--danger"
                            onClick={() => handleRemove(line, index)}
                          >
                            <Trash2 size={15} strokeWidth={2.2} /> Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="bag-note">
              <Truck size={18} strokeWidth={2.1} aria-hidden="true" />
              <p>
                <strong>Delivery estimate:</strong> 2–4 working days. Free anywhere in India on
                orders over ₹999.
              </p>
            </div>
          </section>

          <aside className="summary-card bag-summary" aria-label="Order summary">
            <h2 className="summary-card__title">
              <ReceiptText size={20} strokeWidth={2.2} aria-hidden="true" /> Order summary
            </h2>

            <div
              className={`delivery-meter${quote.qualifiesForFreeDelivery ? ' is-unlocked' : ''}`}
            >
              <p>
                {quote.qualifiesForFreeDelivery ? (
                  <>
                    <Sparkles size={16} strokeWidth={2.3} aria-hidden="true" />
                    <span>
                      <strong>Free delivery unlocked!</strong> Nice bag.
                    </span>
                  </>
                ) : (
                  <span>
                    Add <strong>{formatINR(quote.amountForFreeDelivery)}</strong> more for free
                    delivery
                  </span>
                )}
              </p>
              <div
                className="meter"
                role="progressbar"
                aria-label="Progress towards free delivery"
                aria-valuemin={0}
                aria-valuemax={FREE_DELIVERY_THRESHOLD}
                aria-valuenow={Math.min(FREE_DELIVERY_THRESHOLD, Math.max(0, quote.amountBeforeDelivery))}
              >
                <span style={{ width: `${progress}%` }} />
              </div>
            </div>

            {appliedCoupon ? (
              <div className="applied-coupon">
                <span className="applied-coupon__icon" aria-hidden="true">
                  <Ticket size={19} strokeWidth={2.2} />
                </span>
                <div className="applied-coupon__text">
                  <strong>{appliedCoupon.code} applied</strong>
                  <small>
                    {appliedCoupon.title} · You saved {formatINR(quote.couponDiscount)}
                  </small>
                </div>
                <button
                  type="button"
                  className="icon-btn icon-btn--quiet icon-btn--small"
                  aria-label={`Remove coupon ${appliedCoupon.code}`}
                  onClick={handleRemoveCoupon}
                >
                  <X size={17} strokeWidth={2.6} />
                </button>
              </div>
            ) : (
              <Link to="/coupons" className="coupon-cta">
                <span className="coupon-cta__icon" aria-hidden="true">
                  <Ticket size={20} strokeWidth={2.2} />
                </span>
                <span className="coupon-cta__text">
                  <strong>Find your best deal</strong>
                  <small>Coupons from 10% off to flat ₹250 off</small>
                </span>
                <ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
              </Link>
            )}

            <dl className="price-breakdown">
              <div>
                <dt>Total MRP</dt>
                <dd>{formatINR(quote.totalMrp)}</dd>
              </div>
              <div>
                <dt>Product discount</dt>
                <dd className="is-saving">− {formatINR(quote.productDiscount)}</dd>
              </div>
              {appliedCoupon && (
                <div>
                  <dt>Coupon discount ({appliedCoupon.code})</dt>
                  <dd className="is-saving">− {formatINR(quote.couponDiscount)}</dd>
                </div>
              )}
              <div>
                <dt>Delivery fee</dt>
                <dd>
                  {quote.deliveryFee === 0 ? (
                    <>
                      <s className="breakdown-strike">{formatINR(49)}</s>{' '}
                      <span className="free-tag">FREE</span>
                    </>
                  ) : (
                    formatINR(quote.deliveryFee)
                  )}
                </dd>
              </div>
              <div className="breakdown-total">
                <dt>Amount payable</dt>
                <dd>{formatINR(quote.amountPayable)}</dd>
              </div>
            </dl>

            <div className="savings-highlight">
              <Sparkles size={17} strokeWidth={2.3} aria-hidden="true" />
              <span>
                You're saving <strong>{formatINR(quote.totalSavings)}</strong> on this order
              </span>
            </div>

            <Link to="/checkout" className="btn btn--primary btn--lg summary-cta">
              Proceed to checkout
              <ArrowRight size={19} strokeWidth={2.5} aria-hidden="true" />
            </Link>
            <p className="secure-note">
              <Lock size={14} strokeWidth={2.2} aria-hidden="true" /> Secure mock checkout · no real
              money moves
            </p>

            {appliedCoupon && (
              <Link to="/coupons" className="summary-card__link">
                View all coupons
              </Link>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
