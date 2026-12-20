import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  Download,
  PartyPopper,
  ReceiptText,
  Share2,
  ShoppingBag,
  Sparkles,
  Ticket,
  Truck,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FlowSteps } from '../components/Layout';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { formatDeliveryDate } from '../lib/delivery';
import { formatDateTime, formatINR, formatPhone } from '../lib/format';
import { copyText } from '../lib/ids';
import { buildReceiptText, buildShareText } from '../lib/receipt';
import type { Order } from '../types';

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function triggerConfetti() {
  if (prefersReducedMotion()) return () => undefined;
  let cancelled = false;

  import('canvas-confetti')
    .then(({ default: confetti }) => {
      if (cancelled) return;
      const colors = ['#D7F25B', '#FF5B22', '#171712', '#F7B6C8', '#B8DDF7', '#FFFDF5'];
      confetti({
        particleCount: 90,
        spread: 78,
        startVelocity: 42,
        origin: { x: 0.5, y: 0.32 },
        colors,
        disableForReducedMotion: true,
      });
      window.setTimeout(() => {
        if (cancelled) return;
        confetti({
          particleCount: 55,
          angle: 60,
          spread: 60,
          origin: { x: 0.05, y: 0.6 },
          colors,
          disableForReducedMotion: true,
        });
        confetti({
          particleCount: 55,
          angle: 120,
          spread: 60,
          origin: { x: 0.95, y: 0.6 },
          colors,
          disableForReducedMotion: true,
        });
      }, 220);
    })
    .catch(() => {
      // Confetti is a nice-to-have; the success screen works without it.
    });

  return () => {
    cancelled = true;
  };
}

function downloadReceipt(order: Order) {
  const text = buildReceiptText(order);
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `nimbu-receipt-${order.id}.txt`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export default function SuccessPage() {
  const { state } = useStore();
  const { showToast } = useToast();
  const order = state.lastOrder;
  const [shared, setShared] = useState(false);
  const sharedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!order) return;
    return triggerConfetti();
  }, [order]);

  useEffect(
    () => () => {
      if (sharedTimerRef.current !== null) window.clearTimeout(sharedTimerRef.current);
    },
    [],
  );

  if (!order) {
    return (
      <div className="page success-page">
        <div className="container">
          <FlowSteps current="done" />
          <section className="empty-checkout" aria-labelledby="no-order-title">
            <div className="empty-art" aria-hidden="true">
              <span className="empty-art__big">?</span>
              <span className="empty-art__emoji">
                <ReceiptText size={42} strokeWidth={1.7} />
              </span>
            </div>
            <p className="eyebrow">NO RECENT ORDER</p>
            <h1 id="no-order-title" className="page-title">
              Nothing to show <em>here yet.</em>
            </h1>
            <p className="page-sub">
              Once you place an order, its confirmation and receipt will appear on this page.
            </p>
            <Link to="/#catalogue" className="btn btn--primary btn--lg">
              <ShoppingBag size={18} strokeWidth={2.2} /> Start shopping
            </Link>
          </section>
        </div>
      </div>
    );
  }

  const placed = formatDateTime(order.createdAt);
  const address = order.address;
  const totalSaved = order.productDiscount + order.couponDiscount;

  const handleShare = async () => {
    const shareText = buildShareText(order);
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: `Nimbu order ${order.id}`, text: shareText });
        setShared(true);
        showToast('Order details shared.', { tone: 'success', duration: 2400 });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        // Fall through to clipboard.
      }
    }
    const copied = await copyText(shareText);
    if (copied) {
      setShared(true);
      showToast('Order summary copied — paste it anywhere to share.', { tone: 'success' });
      if (sharedTimerRef.current !== null) window.clearTimeout(sharedTimerRef.current);
      sharedTimerRef.current = window.setTimeout(() => setShared(false), 2600);
    } else {
      showToast("Couldn't share automatically. You can download the receipt instead.", {
        tone: 'error',
      });
    }
  };

  return (
    <div className="page success-page">
      <div className="container">
        <FlowSteps current="done" />

        <section className="success-hero" aria-labelledby="success-title">
          <div className="success-check" aria-hidden="true">
            <span className="success-check__burst" />
            <svg viewBox="0 0 96 96" className="success-check__svg">
              <circle cx="48" cy="48" r="42" className="success-check__circle" />
              <path d="M30 50l12 12 24-28" className="success-check__tick" />
            </svg>
            <span className="success-spark success-spark--one">✦</span>
            <span className="success-spark success-spark--two">✦</span>
            <span className="success-spark success-spark--three">✦</span>
          </div>

          <p className="eyebrow">
            <PartyPopper size={15} strokeWidth={2.3} aria-hidden="true" /> ORDER CONFIRMED · MOCK
            PAYMENT
          </p>
          <h1 id="success-title" className="page-title">
            It's on its way, <em>{address.fullName.split(' ')[0]}!</em>
          </h1>
          <p className="page-sub">
            Thank you for shopping with Nimbu. We've sent a (pretend) confirmation to your inbox
            and your good things are being wrapped as we speak.
          </p>

          <div className="success-meta" aria-label="Order details">
            <div className="success-meta__item success-meta__item--id">
              <small>Order ID</small>
              <strong data-testid="order-id">{order.id}</strong>
            </div>
            <div className="success-meta__item">
              <small>Amount paid</small>
              <strong>{formatINR(order.amountPaid)}</strong>
            </div>
            <div className="success-meta__item">
              <small>Payment method</small>
              <strong>{order.paymentLabel}</strong>
            </div>
            <div className="success-meta__item">
              <small>Date &amp; time</small>
              <strong>
                {placed.date} · {placed.time}
              </strong>
            </div>
          </div>

          <div className="success-actions">
            <button type="button" className="btn btn--dark btn--lg" onClick={() => downloadReceipt(order)}>
              <Download size={18} strokeWidth={2.3} aria-hidden="true" /> Download receipt
            </button>
            <button type="button" className="btn btn--ghost btn--lg" onClick={handleShare}>
              {shared ? (
                <>
                  <Check size={18} strokeWidth={2.5} aria-hidden="true" /> Shared!
                </>
              ) : (
                <>
                  <Share2 size={18} strokeWidth={2.3} aria-hidden="true" /> Share order
                </>
              )}
            </button>
          </div>
        </section>

        <div className="success-layout">
          <section className="success-card" aria-labelledby="success-items-title">
            <header className="success-card__head">
              <div>
                <p className="eyebrow">IN THIS ORDER</p>
                <h2 id="success-items-title">
                  {order.totalItems} {order.totalItems === 1 ? 'item' : 'items'}, packed with care
                </h2>
              </div>
              <span className="count-pill">{order.totalItems}</span>
            </header>

            <ul className="order-items">
              {order.items.map((item) => (
                <li key={`${item.productId}-${item.variantId}`} className="order-item">
                  <div className="order-item__media">
                    <img
                      src={item.image}
                      alt={item.name}
                      width={800}
                      height={1000}
                      loading="lazy"
                    />
                    <span className="order-item__qty" aria-label={`Quantity ${item.quantity}`}>
                      ×{item.quantity}
                    </span>
                  </div>
                  <div className="order-item__info">
                    <p className="product-brand">{item.brand}</p>
                    <h3>{item.name}</h3>
                    <p className="order-item__variant">{item.variantLabel}</p>
                  </div>
                  <div className="order-item__price">
                    <strong>{formatINR(item.linePrice)}</strong>
                    <s>{formatINR(item.lineMrp)}</s>
                  </div>
                </li>
              ))}
            </ul>

            <dl className="price-breakdown success-breakdown">
              <div>
                <dt>Total MRP</dt>
                <dd>{formatINR(order.totalMrp)}</dd>
              </div>
              <div>
                <dt>Product discount</dt>
                <dd className="is-saving">− {formatINR(order.productDiscount)}</dd>
              </div>
              {order.couponDiscount > 0 && (
                <div>
                  <dt>Coupon discount{order.couponCode ? ` (${order.couponCode})` : ''}</dt>
                  <dd className="is-saving">− {formatINR(order.couponDiscount)}</dd>
                </div>
              )}
              <div>
                <dt>Delivery fee</dt>
                <dd>
                  {order.deliveryFee === 0 ? (
                    <span className="free-tag">FREE</span>
                  ) : (
                    formatINR(order.deliveryFee)
                  )}
                </dd>
              </div>
              <div className="breakdown-total">
                <dt>Amount paid</dt>
                <dd>{formatINR(order.amountPaid)}</dd>
              </div>
            </dl>

            {totalSaved > 0 && (
              <div className="savings-highlight">
                <Sparkles size={17} strokeWidth={2.3} aria-hidden="true" />
                <span>
                  You saved <strong>{formatINR(totalSaved)}</strong> on this order
                </span>
              </div>
            )}

            {order.couponCode && (
              <p className="success-coupon-used">
                <Ticket size={15} strokeWidth={2.2} aria-hidden="true" /> Coupon{' '}
                <strong>{order.couponCode}</strong> was applied to this order.
              </p>
            )}
          </section>

          <aside className="success-side">
            <section className="success-card success-delivery" aria-labelledby="success-delivery-title">
              <p className="eyebrow">ESTIMATED DELIVERY</p>
              <h2 id="success-delivery-title" className="success-delivery__date">
                {formatDeliveryDate(order.deliverySlot.date)}
              </h2>
              <p className="success-delivery__slot">
                <Clock3 size={16} strokeWidth={2.3} aria-hidden="true" />
                {order.deliverySlot.slotLabel}
              </p>

              <div className="success-delivery__timeline" aria-hidden="true">
                <span className="is-done">
                  <Check size={12} strokeWidth={3.2} />
                </span>
                <i />
                <span className="is-done">
                  <Check size={12} strokeWidth={3.2} />
                </span>
                <i />
                <span>
                  <Truck size={13} strokeWidth={2.6} />
                </span>
              </div>
              <div className="success-delivery__labels" aria-hidden="true">
                <span>Confirmed</span>
                <span>Packed</span>
                <span>On the way</span>
              </div>

              <div className="success-address">
                <p className="success-address__title">
                  <CalendarDays size={16} strokeWidth={2.2} aria-hidden="true" /> Delivering to{' '}
                  <span className="address-label">{address.label}</span>
                </p>
                <strong>{address.fullName}</strong>
                <p>
                  {address.line1}
                  {address.line2 ? `, ${address.line2}` : ''}
                  <br />
                  {address.city}, {address.state} — {address.pincode}
                </p>
                <span>Phone: {formatPhone(address.phone)}</span>
              </div>
            </section>

            <div className="success-continue">
              <Link to="/" className="btn btn--primary btn--lg summary-cta">
                Continue shopping <ArrowRight size={19} strokeWidth={2.5} aria-hidden="true" />
              </Link>
              <p className="secure-note">
                Your bag has been cleared. The order and receipt stay saved on this device.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
