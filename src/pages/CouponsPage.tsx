import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Copy,
  Info,
  LoaderCircle,
  ShoppingBag,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FlowSteps } from '../components/Layout';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { COUPONS } from '../data/coupons';
import { formatDate, formatINR } from '../lib/format';
import { copyText } from '../lib/ids';
import {
  couponSubline,
  isExpired,
  splitCoupons,
  validateCouponCode,
} from '../lib/coupons';
import type { CouponEvaluation } from '../types';

const APPLY_DELAY_MS = 260;

interface CouponCardProps {
  evaluation: CouponEvaluation;
  isBest: boolean;
  isApplied: boolean;
  expanded: boolean;
  applying: string | null;
  copiedCode: string | null;
  anyApplying: boolean;
  onToggleTerms: () => void;
  onCopy: (code: string) => void;
  onApply: (evaluation: CouponEvaluation) => void;
}

function CouponCard({
  evaluation,
  isBest,
  isApplied,
  expanded,
  applying,
  copiedCode,
  anyApplying,
  onToggleTerms,
  onCopy,
  onApply,
}: CouponCardProps) {
  const { coupon, eligible, discount, reason, status } = evaluation;
  const bigValue = coupon.type === 'flat' ? formatINR(coupon.value) : `${coupon.value}%`;
  const termsId = `terms-${coupon.code}`;
  const titleId = `coupon-title-${coupon.code}`;
  const isApplyingThis = applying === coupon.code;

  const classes = [
    'coupon-card',
    `coupon-card--${coupon.theme}`,
    eligible ? 'is-available' : 'is-unavailable',
    isBest ? 'is-best' : '',
    isApplied ? 'is-applied' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <article className={classes} aria-labelledby={titleId}>
      <div className="coupon-stub" aria-hidden="true">
        <strong className="coupon-stub__value">{bigValue}</strong>
        <span className="coupon-stub__off">OFF</span>
        <small className="coupon-stub__sub">{couponSubline(coupon)}</small>
      </div>

      <div className="coupon-body">
        <div className="coupon-top">
          <div className="coupon-code-wrap">
            <span className="coupon-code">{coupon.code}</span>
            <button
              type="button"
              className="copy-btn"
              aria-label={
                copiedCode === coupon.code
                  ? `Coupon code ${coupon.code} copied`
                  : `Copy coupon code ${coupon.code}`
              }
              onClick={() => onCopy(coupon.code)}
            >
              {copiedCode === coupon.code ? (
                <>
                  <Check size={14} strokeWidth={2.8} aria-hidden="true" /> Copied!
                </>
              ) : (
                <>
                  <Copy size={14} strokeWidth={2.2} aria-hidden="true" /> Copy code
                </>
              )}
            </button>
          </div>

          <div className="coupon-badges">
            {isBest && (
              <span className="best-badge">
                <Sparkles size={13} strokeWidth={2.5} aria-hidden="true" /> Best offer
              </span>
            )}
            {isApplied && (
              <span className="applied-badge">
                <CheckCircle2 size={13} strokeWidth={2.5} aria-hidden="true" /> Applied
              </span>
            )}
            {!eligible && (
              <span className="unavailable-badge">
                {status === 'expired' ? 'Expired' : 'Locked'}
              </span>
            )}
          </div>
        </div>

        <h3 id={titleId} className="coupon-title">
          {coupon.title}
        </h3>
        <p className="coupon-desc">{coupon.description}</p>

        <ul className="coupon-meta">
          <li>
            <ShoppingBag size={14} strokeWidth={2.2} aria-hidden="true" />
            Min. order <strong>{formatINR(coupon.minOrder)}</strong>
          </li>
          <li>
            <CalendarDays size={14} strokeWidth={2.2} aria-hidden="true" />
            {status === 'expired' ? 'Expired' : 'Valid till'}{' '}
            <strong>{formatDate(coupon.expiry)}</strong>
          </li>
        </ul>

        {!eligible && reason && (
          <p className="coupon-reason">
            <Info size={15} strokeWidth={2.3} aria-hidden="true" /> {reason}
          </p>
        )}
        {eligible && isBest && !isApplied && (
          <p className="coupon-best-note">Saves the most on your bag right now.</p>
        )}
        {eligible && isApplied && (
          <p className="coupon-best-note">You're saving {formatINR(discount)} with this coupon.</p>
        )}

        <div className="coupon-actions">
          <button
            type="button"
            className="terms-toggle"
            aria-expanded={expanded}
            aria-controls={termsId}
            onClick={onToggleTerms}
          >
            Terms &amp; conditions
            <ChevronDown
              size={16}
              strokeWidth={2.4}
              aria-hidden="true"
              className={expanded ? 'is-open' : ''}
            />
          </button>

          {eligible ? (
            isApplied ? (
              <span className="btn btn--applied">
                <Check size={17} strokeWidth={2.8} aria-hidden="true" /> Applied
              </span>
            ) : (
              <button
                type="button"
                className="btn btn--dark coupon-apply"
                disabled={anyApplying}
                onClick={() => onApply(evaluation)}
              >
                {isApplyingThis ? (
                  <>
                    <LoaderCircle size={17} className="spin" aria-hidden="true" /> Applying…
                  </>
                ) : (
                  <>Apply &amp; save {formatINR(discount)}</>
                )}
              </button>
            )
          ) : (
            <span className="btn btn--disabled" aria-disabled="true">
              {status === 'expired' ? 'Offer expired' : 'Not eligible yet'}
            </span>
          )}
        </div>

        <div id={termsId} className="coupon-terms" hidden={!expanded}>
          <ul>
            {coupon.terms.map((term) => (
              <li key={term}>{term}</li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  );
}

export default function CouponsPage() {
  const { dispatch, quote } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [codeInput, setCodeInput] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [applying, setApplying] = useState<string | null>(null);
  const [expandedCode, setExpandedCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const applyTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const applyingRef = useRef<string | null>(null);

  const { available, unavailable } = useMemo(() => splitCoupons(quote.subtotal), [quote.subtotal]);
  const bestCouponCode = available[0]?.coupon.code ?? null;
  const appliedCode = quote.appliedCoupon?.code ?? null;

  useEffect(
    () => () => {
      if (applyTimerRef.current !== null) window.clearTimeout(applyTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    },
    [],
  );

  const applyCouponAndReturn = (code: string, discount: number) => {
    if (applyingRef.current) return;
    applyingRef.current = code;
    setApplying(code);
    setManualError(null);

    applyTimerRef.current = window.setTimeout(() => {
      applyTimerRef.current = null;
      applyingRef.current = null;
      setApplying(null);
      dispatch({ type: 'APPLY_COUPON', code });
      showToast(`Coupon ${code} applied — you saved ${formatINR(discount)}!`, { tone: 'success' });
      navigate('/bag');
    }, APPLY_DELAY_MS);
  };

  const handleApply = (evaluation: CouponEvaluation) => {
    if (!evaluation.eligible || applyingRef.current) return;
    applyCouponAndReturn(evaluation.coupon.code, evaluation.discount);
  };

  const handleManualSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (applyingRef.current) return;
    const result = validateCouponCode(codeInput, quote.subtotal);
    if (result.error || !result.evaluation) {
      setManualError(result.error ?? 'This coupon cannot be applied right now.');
      inputRef.current?.focus();
      return;
    }
    if (result.normalized === appliedCode) {
      showToast(`${result.normalized} is already applied to your bag.`, { tone: 'default' });
      navigate('/bag');
      return;
    }
    applyCouponAndReturn(result.normalized, result.evaluation.discount);
  };

  const handleCopy = async (code: string) => {
    const copied = await copyText(code);
    if (copied) {
      setCopiedCode(code);
      showToast(`Coupon code ${code} copied.`, { tone: 'success', duration: 2200 });
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedCode(null);
        copyTimerRef.current = null;
      }, 2000);
    } else {
      showToast("Couldn't copy automatically. Please select and copy the code.", { tone: 'error' });
    }
  };

  const activeCoupons = COUPONS.filter((coupon) => !isExpired(coupon.expiry));
  const nextUnlock = [...activeCoupons].sort((a, b) => a.minOrder - b.minOrder)[0];
  const unlockShortfall = nextUnlock ? Math.max(0, nextUnlock.minOrder - quote.subtotal) : 0;
  const unavailableCount = unavailable.length;

  return (
    <div className="page coupons-page">
      <div className="container">
        <FlowSteps current="coupons" />

        <header className="page-head coupons-head">
          <div>
            <p className="eyebrow">COUPONS &amp; DEALS</p>
            <h1 className="page-title">
              A little less on your <em>bag.</em>
            </h1>
          </div>
          <p className="coupons-lede">
            Pick one offer and we'll take you straight back to your bag with the new total. No
            stacking, no fine-print surprises — every rule is written right here.
          </p>
        </header>

        {quote.totalItems === 0 && (
          <div className="notice-banner" role="status">
            <ShoppingBag size={21} strokeWidth={2.1} aria-hidden="true" />
            <p>
              <strong>Your bag is empty right now.</strong> Browse the offers below — add something
              nice and they'll unlock automatically.
            </p>
            <Link to="/#catalogue" className="btn btn--small btn--dark">
              Shop now
            </Link>
          </div>
        )}

        <section className="coupon-entry" aria-labelledby="coupon-entry-title">
          <div className="coupon-entry__intro">
            <span className="coupon-entry__icon" aria-hidden="true">
              <Ticket size={24} strokeWidth={2.1} />
            </span>
            <div>
              <h2 id="coupon-entry-title">Have a code?</h2>
              <p>Type it in and we'll check it against your bag instantly.</p>
            </div>
          </div>

          <form className="coupon-entry__form" onSubmit={handleManualSubmit} noValidate>
            <label htmlFor="coupon-code" className="sr-only">
              Coupon code
            </label>
            <div className={`coupon-input${manualError ? ' has-error' : ''}`}>
              <Ticket size={18} strokeWidth={2.2} aria-hidden="true" />
              <input
                ref={inputRef}
                id="coupon-code"
                name="coupon-code"
                type="text"
                value={codeInput}
                placeholder="e.g. NIMBU10"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={20}
                aria-invalid={Boolean(manualError)}
                aria-describedby={manualError ? 'coupon-code-error' : 'coupon-code-hint'}
                onChange={(event) => {
                  setCodeInput(event.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 20));
                  if (manualError) setManualError(null);
                }}
              />
              <button type="submit" className="btn btn--dark" disabled={Boolean(applying)}>
                {applying ? (
                  <>
                    <LoaderCircle size={17} className="spin" aria-hidden="true" /> Applying…
                  </>
                ) : (
                  'Apply code'
                )}
              </button>
            </div>
            {manualError ? (
              <p id="coupon-code-error" className="field-error" role="alert">
                <CircleAlert size={15} strokeWidth={2.3} aria-hidden="true" /> {manualError}
              </p>
            ) : (
              <p id="coupon-code-hint" className="field-hint">
                Codes are case-insensitive. One coupon per order.
              </p>
            )}
          </form>
        </section>

        <div className="coupons-layout">
          <div className="coupons-main">
            <section className="coupon-section" aria-labelledby="available-title">
              <div className="section-row">
                <div>
                  <h2 id="available-title">
                    Available for your bag <span className="count-pill">{available.length}</span>
                  </h2>
                  <p>Sorted by the biggest saving first.</p>
                </div>
              </div>

              {available.length > 0 ? (
                <div className="coupon-list">
                  {available.map((evaluation) => (
                    <CouponCard
                      key={evaluation.coupon.code}
                      evaluation={evaluation}
                      isBest={evaluation.coupon.code === bestCouponCode}
                      isApplied={evaluation.coupon.code === appliedCode}
                      expanded={expandedCode === evaluation.coupon.code}
                      applying={applying}
                      copiedCode={copiedCode}
                      anyApplying={Boolean(applying)}
                      onToggleTerms={() =>
                        setExpandedCode((current) =>
                          current === evaluation.coupon.code ? null : evaluation.coupon.code,
                        )
                      }
                      onCopy={handleCopy}
                      onApply={handleApply}
                    />
                  ))}
                </div>
              ) : (
                <div className="coupon-none">
                  <div className="coupon-none__icon" aria-hidden="true">
                    <Ticket size={34} strokeWidth={1.7} />
                  </div>
                  <h3>No offers unlocked yet.</h3>
                  <p>
                    {unlockShortfall > 0
                      ? `Add ${formatINR(unlockShortfall)} more to your bag to unlock your first offer.`
                      : 'Add a few things to your bag and your offers will appear here.'}
                  </p>
                  <Link to="/#catalogue" className="btn btn--primary">
                    Browse the goods <ArrowRight size={17} />
                  </Link>
                </div>
              )}
            </section>

            <section className="coupon-section" aria-labelledby="unavailable-title">
              <div className="section-row">
                <div>
                  <h2 id="unavailable-title">
                    Not quite yet{' '}
                    <span className="count-pill count-pill--muted">{unavailableCount}</span>
                  </h2>
                  <p>These need a little more in your bag, or they've retired.</p>
                </div>
              </div>

              {unavailable.length > 0 ? (
                <div className="coupon-list">
                  {unavailable.map((evaluation) => (
                    <CouponCard
                      key={evaluation.coupon.code}
                      evaluation={evaluation}
                      isBest={false}
                      isApplied={false}
                      expanded={expandedCode === evaluation.coupon.code}
                      applying={applying}
                      copiedCode={copiedCode}
                      anyApplying={Boolean(applying)}
                      onToggleTerms={() =>
                        setExpandedCode((current) =>
                          current === evaluation.coupon.code ? null : evaluation.coupon.code,
                        )
                      }
                      onCopy={handleCopy}
                      onApply={handleApply}
                    />
                  ))}
                </div>
              ) : (
                <p className="coupon-all-clear">
                  <CheckCircle2 size={18} strokeWidth={2.3} aria-hidden="true" /> Every coupon is
                  unlocked on this bag. Lucky you!
                </p>
              )}
            </section>
          </div>

          <aside className="coupons-side" aria-label="Bag summary">
            <div className="summary-card coupons-summary">
              <h2 className="summary-card__title">
                <ShoppingBag size={20} strokeWidth={2.2} aria-hidden="true" /> Your bag
              </h2>
              <p className="coupons-summary__count">
                {quote.totalItems} {quote.totalItems === 1 ? 'item' : 'items'} · {quote.lineCount}{' '}
                {quote.lineCount === 1 ? 'style' : 'styles'}
              </p>

              <dl className="price-breakdown">
                <div>
                  <dt>Bag total</dt>
                  <dd>{formatINR(quote.subtotal)}</dd>
                </div>
                <div>
                  <dt>Coupon</dt>
                  <dd>
                    {quote.appliedCoupon ? (
                      <span className="is-saving">− {formatINR(quote.couponDiscount)}</span>
                    ) : (
                      '—'
                    )}
                  </dd>
                </div>
                <div>
                  <dt>Delivery</dt>
                  <dd>
                    {quote.lines.length === 0 ? (
                      '—'
                    ) : quote.qualifiesForFreeDelivery ? (
                      <span className="free-tag">FREE</span>
                    ) : (
                      formatINR(quote.deliveryFee)
                    )}
                  </dd>
                </div>
                <div className="breakdown-total">
                  <dt>To pay</dt>
                  <dd>{formatINR(quote.amountPayable)}</dd>
                </div>
              </dl>

              <div className="savings-highlight">
                <Sparkles size={17} strokeWidth={2.3} aria-hidden="true" />
                <span>
                  You're saving <strong>{formatINR(quote.totalSavings)}</strong>
                </span>
              </div>

              {quote.appliedCoupon && appliedCode && (
                <p className="coupons-summary__applied">
                  <CheckCircle2 size={16} strokeWidth={2.4} aria-hidden="true" /> {appliedCode} is
                  applied to your bag
                </p>
              )}

              <Link to="/bag" className="btn btn--primary btn--lg summary-cta">
                Back to bag <ArrowRight size={18} strokeWidth={2.5} aria-hidden="true" />
              </Link>
              <p className="secure-note">
                Applying a coupon replaces any coupon already on your bag.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
