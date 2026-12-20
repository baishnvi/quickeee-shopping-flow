import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  CircleAlert,
  Clock3,
  LoaderCircle,
  Lock,
  MapPin,
  Pencil,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Ticket,
  Truck,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AddressModal } from '../components/AddressModal';
import { FlowSteps } from '../components/Layout';
import { Modal } from '../components/Modal';
import { PaymentPanel } from '../components/PaymentPanel';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import {
  DEFAULT_DELIVERY_SLOT,
  DELIVERY_TIME_SLOTS,
  formatDeliveryDate,
  getDeliveryDateOptions,
  slotLabelFor,
} from '../lib/delivery';
import { formatINR, formatPhone } from '../lib/format';
import { generateOrderId } from '../lib/ids';
import { COD_LIMIT } from '../lib/pricing';
import {
  createInitialPaymentState,
  describePayment,
  isPaymentValid,
  shouldFailPayment,
  toLastPayment,
  validateUpiId,
  type PaymentState,
} from '../lib/payment';
import type { Order, OrderLine, SlotId } from '../types';

/** Simulated network time for the mock payment gateway. */
export const PAYMENT_PROCESSING_MS = 1800;

type PaymentStatus = 'idle' | 'processing' | 'failed';

function payHint(payment: PaymentState, codAllowed: boolean): string {
  if (payment.method === 'upi') {
    if (payment.upiApp) return 'Ready — your UPI app is selected.';
    if (!payment.upiId.trim()) return 'Pick a UPI app or enter your UPI ID to pay.';
    const error = validateUpiId(payment.upiId);
    return error ?? 'UPI ID looks good.';
  }
  if (payment.method === 'card') return 'Fill in your card details to enable payment.';
  if (payment.method === 'netbanking') return 'Choose your bank to enable payment.';
  if (payment.method === 'cod') {
    return codAllowed
      ? 'Pay in cash when your order arrives.'
      : `COD isn't available for orders of ${formatINR(COD_LIMIT)} or more.`;
  }
  return '';
}

export default function CheckoutPage() {
  const { state, dispatch, quote, selectedAddress } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [payment, setPayment] = useState<PaymentState>(() =>
    createInitialPaymentState(state.lastPayment, quote.amountPayable),
  );
  const [addressOpen, setAddressOpen] = useState(false);
  const [status, setStatus] = useState<PaymentStatus>('idle');
  const [failureMessage, setFailureMessage] = useState<string | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);

  const dateOptions = useMemo(() => getDeliveryDateOptions(), []);
  const [slotDate, setSlotDate] = useState(dateOptions[0]?.date ?? '');
  const [slotId, setSlotId] = useState<SlotId>(DEFAULT_DELIVERY_SLOT);

  const timerRef = useRef<number | null>(null);
  const processingRef = useRef(false);
  const completedRef = useRef(false);

  const hasItems = quote.lines.length > 0;
  const codAllowed = quote.codAvailable;
  const valid = hasItems && isPaymentValid(payment, quote.amountPayable, hasItems);

  // Reserve space for the fixed mobile pay bar so it never covers the footer.
  useEffect(() => {
    if (!hasItems) return;
    document.body.classList.add('has-paybar');
    return () => document.body.classList.remove('has-paybar');
  }, [hasItems]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      processingRef.current = false;
    },
    [],
  );

  // If the bag drops below the COD limit while COD is selected, switch away.
  useEffect(() => {
    if (payment.method === 'cod' && !codAllowed) {
      setPayment((previous) => ({ ...previous, method: 'upi' }));
    }
  }, [codAllowed, payment.method]);

  const buildOrder = (): Order | null => {
    if (quote.lines.length === 0) return null;
    const items: OrderLine[] = quote.lines.map((line) => ({
      productId: line.product.id,
      name: line.product.name,
      brand: line.product.brand,
      image: line.product.image,
      variantLabel: line.variant.label,
      variantId: line.variant.id,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      unitMrp: line.unitMrp,
      linePrice: line.linePrice,
      lineMrp: line.lineMrp,
    }));
    return {
      id: generateOrderId(),
      createdAt: new Date().toISOString(),
      items,
      totalItems: quote.totalItems,
      totalMrp: quote.totalMrp,
      productDiscount: quote.productDiscount,
      couponCode: quote.appliedCoupon?.code ?? null,
      couponDiscount: quote.couponDiscount,
      deliveryFee: quote.deliveryFee,
      amountPaid: quote.amountPayable,
      paymentMethod: payment.method,
      paymentLabel: describePayment(payment),
      address: selectedAddress,
      deliverySlot: {
        date: slotDate,
        slotId,
        slotLabel: slotLabelFor(slotId),
      },
    };
  };

  const runPayment = () => {
    if (processingRef.current || !hasItems || !isPaymentValid(payment, quote.amountPayable, hasItems)) {
      return;
    }
    processingRef.current = true;
    setFailureMessage(null);
    setStatus('processing');

    const snapshot = buildOrder();
    const paymentSnapshot = payment;

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      processingRef.current = false;

      if (shouldFailPayment(paymentSnapshot) || !snapshot) {
        setStatus('failed');
        setFailureMessage(
          'Your bank declined this UPI ID (mock failure). No money was deducted. Double-check the UPI ID or try another payment method.',
        );
        return;
      }

      completedRef.current = true;
      setStatus('idle');
      dispatch({ type: 'PLACE_ORDER', order: snapshot, payment: toLastPayment(paymentSnapshot) });
      navigate('/success', { replace: true });
    }, PAYMENT_PROCESSING_MS);
  };

  const handleRetry = () => {
    setStatus('idle');
    setFailureMessage(null);
    window.setTimeout(() => runPayment(), 0);
  };

  const handleChangeMethod = () => {
    setStatus('idle');
    setFailureMessage(null);
    if (payment.method === 'upi' && !payment.upiApp) {
      setPayment((previous) => ({ ...previous, upiId: '' }));
    }
    window.requestAnimationFrame(() => {
      document.getElementById('pay-tab-upi')?.focus();
    });
  };

  /* ----------------------------- Empty bag ------------------------------- */
  if (!hasItems && !completedRef.current) {
    return (
      <div className="page checkout-page">
        <div className="container">
          <FlowSteps current="checkout" />
          <section className="empty-checkout" aria-labelledby="empty-checkout-title">
            <div className="empty-art" aria-hidden="true">
              <span className="empty-art__big">₹0</span>
              <span className="empty-art__emoji">
                <ReceiptText size={42} strokeWidth={1.7} />
              </span>
            </div>
            <p className="eyebrow">NOTHING TO CHECK OUT YET</p>
            <h1 id="empty-checkout-title" className="page-title">
              Your bag is waiting to be <em>filled.</em>
            </h1>
            <p className="page-sub">
              Add a few good things to your bag first — then come back here to pick an address,
              a delivery slot and how you'd like to pay.
            </p>
            <div className="empty-bag__actions">
              <Link to="/#catalogue" className="btn btn--primary btn--lg">
                <ShoppingBag size={18} strokeWidth={2.2} /> Browse the goods
              </Link>
              <Link to="/coupons" className="btn btn--ghost btn--lg">
                <Ticket size={18} strokeWidth={2.2} /> See coupons
              </Link>
            </div>
          </section>
        </div>
      </div>
    );
  }

  const appliedCoupon = quote.appliedCoupon;
  const hint = payHint(payment, codAllowed);
  const payLabel =
    payment.method === 'cod'
      ? `Place COD order · ${formatINR(quote.amountPayable)}`
      : `Pay ${formatINR(quote.amountPayable)}`;

  const summary = (
    <div className="summary-card checkout-summary">
      <h2 className="summary-card__title">
        <ReceiptText size={20} strokeWidth={2.2} aria-hidden="true" /> Order summary
      </h2>

      <ul className="checkout-mini-list" aria-label="Items in this order">
        {quote.lines.map((line) => (
          <li key={`${line.product.id}-${line.variant.id}`}>
            <span className="checkout-mini-list__media" style={{ background: line.product.tint }}>
              <img
                src={line.product.image}
                alt=""
                width={800}
                height={1000}
                loading="lazy"
              />
              <span className="checkout-mini-list__qty" aria-hidden="true">
                {line.quantity}
              </span>
            </span>
            <span className="checkout-mini-list__text">
              <strong>{line.product.name}</strong>
              <small>
                {line.variant.label} · {line.quantity} × {formatINR(line.unitPrice)}
              </small>
            </span>
            <span className="checkout-mini-list__price">{formatINR(line.linePrice)}</span>
          </li>
        ))}
      </ul>

      {appliedCoupon && (
        <div className="applied-coupon applied-coupon--static">
          <span className="applied-coupon__icon" aria-hidden="true">
            <Ticket size={19} strokeWidth={2.2} />
          </span>
          <div className="applied-coupon__text">
            <strong>{appliedCoupon.code} applied</strong>
            <small>
              {appliedCoupon.title} · saves {formatINR(quote.couponDiscount)}
            </small>
          </div>
          <Link to="/coupons" className="applied-coupon__edit">
            Change
          </Link>
        </div>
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

      <p className="secure-note">
        <Lock size={14} strokeWidth={2.2} aria-hidden="true" /> Mock checkout — no real money
        moves and no card details are stored.
      </p>
    </div>
  );

  return (
    <div className="page checkout-page">
      <div className="container">
        <FlowSteps current="checkout" />

        <header className="page-head">
          <div>
            <p className="eyebrow">SECURE CHECKOUT · {quote.totalItems} {quote.totalItems === 1 ? 'ITEM' : 'ITEMS'}</p>
            <h1 className="page-title">
              Almost at your <em>doorstep.</em>
            </h1>
          </div>
          <Link to="/bag" className="back-link">
            <ArrowLeft size={17} strokeWidth={2.2} /> Back to bag
          </Link>
        </header>

        <div className="checkout-layout">
          <div className="checkout-main">
            {/* --------------------------- Address --------------------------- */}
            <section className="checkout-card" aria-labelledby="checkout-address-title">
              <header className="checkout-card__head">
                <span className="checkout-step" aria-hidden="true">
                  1
                </span>
                <div>
                  <h2 id="checkout-address-title">Delivery address</h2>
                  <p>Where should your good things land?</p>
                </div>
              </header>

              <div className="address-card">
                <span className="address-card__icon" aria-hidden="true">
                  <MapPin size={21} strokeWidth={2.2} />
                </span>
                <div className="address-card__body">
                  <div className="address-card__top">
                    <strong>{selectedAddress.fullName}</strong>
                    <span className="address-label">{selectedAddress.label}</span>
                  </div>
                  <p>
                    {selectedAddress.line1}
                    {selectedAddress.line2 ? `, ${selectedAddress.line2}` : ''}
                    <br />
                    {selectedAddress.city}, {selectedAddress.state} — {selectedAddress.pincode}
                  </p>
                  <span className="address-card__phone">
                    Phone: {formatPhone(selectedAddress.phone)}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn--ghost btn--small address-card__change"
                  onClick={() => setAddressOpen(true)}
                >
                  <Pencil size={15} strokeWidth={2.3} aria-hidden="true" /> Change
                </button>
              </div>

              <button
                type="button"
                className="add-address-inline"
                onClick={() => setAddressOpen(true)}
              >
                <span aria-hidden="true">+</span> Add a new address
              </button>
            </section>

            {/* ------------------------ Delivery slot ------------------------ */}
            <section className="checkout-card" aria-labelledby="checkout-slot-title">
              <header className="checkout-card__head">
                <span className="checkout-step" aria-hidden="true">
                  2
                </span>
                <div>
                  <h2 id="checkout-slot-title">Delivery slot</h2>
                  <p>Pick a day and a time window that suits you.</p>
                </div>
              </header>

              <div className="slot-picker">
                <div className="slot-group">
                  <p className="slot-group__label" id="slot-date-label">
                    <CalendarDays size={15} strokeWidth={2.3} aria-hidden="true" /> Choose a day
                  </p>
                  <div className="slot-dates" role="radiogroup" aria-labelledby="slot-date-label">
                    {dateOptions.map((option) => {
                      const selected = slotDate === option.date;
                      return (
                        <button
                          key={option.date}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          className={`slot-date${selected ? ' is-selected' : ''}`}
                          onClick={() => setSlotDate(option.date)}
                        >
                          <small>{option.dayLabel}</small>
                          <strong>{option.dateLabel}</strong>
                          {selected && (
                            <span className="slot-radio__dot" aria-hidden="true">
                              <Check size={12} strokeWidth={3.2} />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="slot-group">
                  <p className="slot-group__label" id="slot-time-label">
                    <Clock3 size={15} strokeWidth={2.3} aria-hidden="true" /> Choose a time window
                  </p>
                  <div className="slot-times" role="radiogroup" aria-labelledby="slot-time-label">
                    {DELIVERY_TIME_SLOTS.map((slot) => {
                      const selected = slotId === slot.id;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          className={`slot-time${selected ? ' is-selected' : ''}`}
                          onClick={() => setSlotId(slot.id)}
                        >
                          <span>{slot.hint}</span>
                          <small>{slot.label}</small>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <p className="slot-summary" role="status">
                <Truck size={16} strokeWidth={2.2} aria-hidden="true" />
                Arriving <strong>{formatDeliveryDate(slotDate)}</strong>, {slotLabelFor(slotId)}
              </p>
            </section>

            {/* -------------------------- Payment ---------------------------- */}
            <section className="checkout-card" aria-labelledby="checkout-payment-title">
              <header className="checkout-card__head">
                <span className="checkout-step" aria-hidden="true">
                  3
                </span>
                <div>
                  <h2 id="checkout-payment-title">Payment method</h2>
                  <p>All payments are mocked. Use only the demo details shown here.</p>
                </div>
              </header>

              <p className="checkout-cod-note">
                <ShieldCheck size={16} strokeWidth={2.2} aria-hidden="true" />
                Cash on Delivery is {codAllowed ? 'available' : 'unavailable'} on this order
                {codAllowed ? '' : ` (limit ${formatINR(COD_LIMIT)})`}.
              </p>

              <PaymentPanel
                payment={payment}
                onChange={setPayment}
                amountPayable={quote.amountPayable}
                codAllowed={codAllowed}
                disabled={status === 'processing'}
              />

              {/* Desktop pay CTA */}
              <div className="checkout-pay-desktop">
                <button
                  type="button"
                  className="btn btn--primary btn--lg checkout-pay-btn"
                  data-testid="pay-button-desktop"
                  disabled={!valid || status === 'processing'}
                  aria-describedby="checkout-pay-hint"
                  onClick={runPayment}
                >
                  {status === 'processing' ? (
                    <>
                      <LoaderCircle size={19} className="spin" aria-hidden="true" /> Processing
                      payment…
                    </>
                  ) : (
                    <>
                      <Lock size={18} strokeWidth={2.3} aria-hidden="true" /> {payLabel}
                    </>
                  )}
                </button>
                <p id="checkout-pay-hint" className="checkout-pay-hint">
                  {hint}
                </p>
              </div>
            </section>
          </div>

          {/* Desktop order summary */}
          <aside className="checkout-aside" aria-label="Order summary">
            {summary}
          </aside>
        </div>
      </div>

      {/* ------------------------ Mobile fixed pay bar ------------------------ */}
      <div className={`mobile-paybar${summaryOpen ? ' is-open' : ''}`}>
        {summaryOpen && (
          <div className="mobile-paybar__sheet" id="mobile-summary">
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
                  <dt>Coupon ({appliedCoupon.code})</dt>
                  <dd className="is-saving">− {formatINR(quote.couponDiscount)}</dd>
                </div>
              )}
              <div>
                <dt>Delivery fee</dt>
                <dd>
                  {quote.deliveryFee === 0 ? (
                    <span className="free-tag">FREE</span>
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
            <p className="mobile-paybar__saving">
              <Sparkles size={15} strokeWidth={2.4} aria-hidden="true" /> You're saving{' '}
              <strong>{formatINR(quote.totalSavings)}</strong> on this order
            </p>
          </div>
        )}

        <div className="mobile-paybar__inner">
          <button
            type="button"
            className="mobile-paybar__total"
            aria-expanded={summaryOpen}
            aria-controls="mobile-summary"
            onClick={() => setSummaryOpen((open) => !open)}
          >
            <small>
              {quote.totalItems} {quote.totalItems === 1 ? 'item' : 'items'} · Total
            </small>
            <strong>{formatINR(quote.amountPayable)}</strong>
            <span className="mobile-paybar__toggle">
              {summaryOpen ? 'Hide' : 'Details'}
              {summaryOpen ? (
                <ChevronDown size={15} strokeWidth={2.6} aria-hidden="true" />
              ) : (
                <ChevronUp size={15} strokeWidth={2.6} aria-hidden="true" />
              )}
            </span>
          </button>

          <button
            type="button"
            className="btn btn--primary mobile-paybar__pay"
            data-testid="pay-button"
            disabled={!valid || status === 'processing'}
            onClick={runPayment}
          >
            {status === 'processing' ? (
              <>
                <LoaderCircle size={18} className="spin" aria-hidden="true" /> Processing…
              </>
            ) : (
              <>
                <Lock size={16} strokeWidth={2.4} aria-hidden="true" /> {payLabel}
              </>
            )}
          </button>
        </div>
        <p className="mobile-paybar__hint" aria-live="polite">
          {status === 'processing' ? 'Please wait — do not close this page.' : hint}
        </p>
      </div>

      {/* ---------------------------- Address modal --------------------------- */}
      <AddressModal
        open={addressOpen}
        onClose={() => setAddressOpen(false)}
        addresses={state.addresses}
        selectedId={state.selectedAddressId}
        onSelect={(id) => {
          dispatch({ type: 'SET_SELECTED_ADDRESS', id });
          const next = state.addresses.find((address) => address.id === id);
          if (next) showToast(`Delivering to your ${next.label.toLowerCase()} address in ${next.city}.`, { tone: 'success' });
        }}
        onAdd={(address) => {
          dispatch({ type: 'ADD_ADDRESS', address });
          showToast(`New address saved — delivering to ${address.city}.`, { tone: 'success' });
        }}
      />

      {/* --------------------------- Processing overlay ----------------------- */}
      {status === 'processing' && (
        <div className="processing-overlay" role="alertdialog" aria-modal="true" aria-labelledby="processing-title" aria-describedby="processing-desc">
          <div className="processing-card">
            <span className="processing-card__spinner" aria-hidden="true">
              <LoaderCircle size={38} className="spin" strokeWidth={2.2} />
            </span>
            <p className="eyebrow">MOCK PAYMENT GATEWAY</p>
            <h2 id="processing-title">Processing your payment…</h2>
            <p id="processing-desc">
              Confirming {formatINR(quote.amountPayable)} via {describePayment(payment)}. Hang
              tight — this takes a couple of seconds.
            </p>
            <div className="processing-card__bar" aria-hidden="true">
              <span />
            </div>
            <small>Please don't tap Pay again or close this tab.</small>
          </div>
        </div>
      )}

      {/* ------------------------------ Failure modal ------------------------- */}
      <Modal
        open={status === 'failed'}
        onClose={handleChangeMethod}
        labelledBy="payment-failed-title"
        className="failure-panel"
        variant="center"
      >
        <div className="failure-art" aria-hidden="true">
          <span className="failure-art__ring" />
          <CircleAlert size={44} strokeWidth={2} />
        </div>
        <p className="eyebrow">PAYMENT FAILED · MOCK</p>
        <h2 id="payment-failed-title">Your payment didn't go through.</h2>
        <p className="failure-copy" role="alert">
          {failureMessage ??
            'Your bank declined this payment (mock failure). No money was deducted.'}
        </p>
        <div className="failure-meta">
          <span>
            <small>Amount attempted</small>
            <strong>{formatINR(quote.amountPayable)}</strong>
          </span>
          <span>
            <small>Method</small>
            <strong>{describePayment(payment)}</strong>
          </span>
        </div>
        <div className="failure-actions">
          <button type="button" className="btn btn--primary btn--lg" onClick={handleRetry}>
            <RotateCcw size={18} strokeWidth={2.4} aria-hidden="true" /> Retry payment
          </button>
          <button type="button" className="btn btn--ghost btn--lg" onClick={handleChangeMethod}>
            Change payment method
          </button>
        </div>
        <p className="failure-note">
          Tip: <code>fail@upi</code> always declines in this demo. Pick a UPI app, another UPI ID
          or a card to complete the order.
        </p>
      </Modal>
    </div>
  );
}
