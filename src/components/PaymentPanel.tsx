import {
  Banknote,
  Check,
  CircleAlert,
  CreditCard,
  Eye,
  EyeOff,
  Info,
  Landmark,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { formatINR } from '../lib/format';
import {
  ALL_BANKS,
  FAIL_UPI_ID,
  NETWORK_LABELS,
  PAYMENT_OPTIONS,
  POPULAR_BANKS,
  SAVED_DEMO_CARDS,
  UPI_APPS,
  bankById,
  detectCardNetwork,
  digitsOnly,
  formatCardNumber,
  formatExpiry,
  validateCard,
  validateUpiId,
  type CardValues,
  type PaymentState,
  type SavedDemoCard,
} from '../lib/payment';
import type { PaymentMethod, UpiAppId } from '../types';

interface PaymentPanelProps {
  payment: PaymentState;
  onChange: (next: PaymentState) => void;
  amountPayable: number;
  codAllowed: boolean;
  disabled?: boolean;
}

const METHOD_ICONS: Record<PaymentMethod, typeof Smartphone> = {
  upi: Smartphone,
  card: CreditCard,
  netbanking: Landmark,
  cod: Banknote,
};

export function PaymentPanel({
  payment,
  onChange,
  amountPayable,
  codAllowed,
  disabled = false,
}: PaymentPanelProps) {
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [showCvv, setShowCvv] = useState(false);
  const tabRefs = useRef<Record<PaymentMethod, HTMLButtonElement | null>>({
    upi: null,
    card: null,
    netbanking: null,
    cod: null,
  });

  const setFieldTouched = (key: string, value = true) => {
    setTouched((previous) => ({ ...previous, [key]: value }));
  };

  // A programmatic clear (e.g. "Change payment method" after a failed UPI attempt)
  // should not leave a stale "required" error behind. The error returns on next blur.
  useEffect(() => {
    if (payment.method === 'upi' && !payment.upiApp && !payment.upiId.trim()) {
      setTouched((previous) => (previous.upiId ? { ...previous, upiId: false } : previous));
    }
  }, [payment.method, payment.upiApp, payment.upiId]);

  const selectMethod = (method: PaymentMethod) => {
    if (disabled) return;
    if (method === 'cod' && !codAllowed) return;
    onChange({ ...payment, method });
  };

  const enabledMethods = PAYMENT_OPTIONS.filter(
    (option) => option.id !== 'cod' || codAllowed,
  ).map((option) => option.id);

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, current: PaymentMethod) => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      return;
    }
    event.preventDefault();
    const index = enabledMethods.indexOf(current);
    let nextIndex = index;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % enabledMethods.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + enabledMethods.length) % enabledMethods.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = enabledMethods.length - 1;
    }
    const nextMethod = enabledMethods[nextIndex];
    selectMethod(nextMethod);
    tabRefs.current[nextMethod]?.focus();
  };

  /* --------------------------------- UPI -------------------------------- */
  const upiError = validateUpiId(payment.upiId);
  const showUpiError = Boolean(touched.upiId && !payment.upiApp && upiError);

  const chooseUpiApp = (appId: UpiAppId) => {
    if (disabled) return;
    setFieldTouched('upiId', false);
    onChange({ ...payment, method: 'upi', upiApp: appId, upiId: '' });
  };

  const handleUpiIdChange = (value: string) => {
    setTouched((previous) => ({ ...previous, upiId: true }));
    onChange({ ...payment, upiId: value.slice(0, 80), upiApp: null });
  };

  /* -------------------------------- Card -------------------------------- */
  const cardErrors = validateCard(payment.card);
  const cardNetwork = detectCardNetwork(payment.card.number);

  const updateCard = (field: keyof CardValues, value: string) => {
    onChange({
      ...payment,
      card: { ...payment.card, [field]: value },
      savedCardId: null,
    });
  };

  const cardErrorVisible = (field: keyof CardValues) =>
    Boolean(touched[`card.${field}`] && cardErrors[field]);

  const applySavedCard = (saved: SavedDemoCard) => {
    if (disabled) return;
    onChange({
      ...payment,
      method: 'card',
      card: {
        number: saved.number,
        expiry: saved.expiry,
        cvv: saved.cvv,
        name: saved.name,
      },
      savedCardId: saved.id,
    });
    setTouched((previous) => ({
      ...previous,
      'card.number': true,
      'card.expiry': true,
      'card.cvv': true,
      'card.name': true,
    }));
    setShowCvv(false);
  };

  const onCardBlur = (field: keyof CardValues) => {
    setFieldTouched(`card.${field}`);
  };

  /* ----------------------------- Net banking ---------------------------- */
  const selectedBank = bankById(payment.bankId ?? '');

  /* ------------------------------- Render ------------------------------- */
  const activeOption = PAYMENT_OPTIONS.find((option) => option.id === payment.method)!;

  return (
    <div className="payment-panel">
      <div className="pay-tabs" role="tablist" aria-label="Payment method">
        {PAYMENT_OPTIONS.map((option) => {
          const Icon = METHOD_ICONS[option.id];
          const selected = payment.method === option.id;
          const unavailable = option.id === 'cod' && !codAllowed;
          const caption = unavailable
            ? 'Unavailable at this total'
            : option.id === 'cod'
              ? 'Cash at your door'
              : option.caption;
          return (
            <button
              key={option.id}
              ref={(node) => {
                tabRefs.current[option.id] = node;
              }}
              type="button"
              role="tab"
              id={`pay-tab-${option.id}`}
              aria-selected={selected}
              aria-controls={`pay-panel-${option.id}`}
              tabIndex={selected ? 0 : -1}
              disabled={unavailable || disabled}
              className={`pay-tab${selected ? ' is-selected' : ''}${unavailable ? ' is-unavailable' : ''}`}
              onClick={() => selectMethod(option.id)}
              onKeyDown={(event) => handleTabKeyDown(event, option.id)}
            >
              <span className="pay-tab__icon" aria-hidden="true">
                <Icon size={20} strokeWidth={2.1} />
              </span>
              <span className="pay-tab__text">
                <strong>{option.name}</strong>
                <small>{caption}</small>
              </span>
              <span className="pay-tab__check" aria-hidden="true">
                {selected && <Check size={13} strokeWidth={3.2} />}
              </span>
            </button>
          );
        })}
      </div>

      <div
        key={payment.method}
        id={`pay-panel-${payment.method}`}
        className="pay-panel"
        role="tabpanel"
        aria-labelledby={`pay-tab-${payment.method}`}
        tabIndex={0}
      >
        <p className="pay-panel__heading">
          <strong>{activeOption.name}</strong>
          <span>{activeOption.caption}</span>
        </p>

        {payment.method === 'upi' && (
          <>
            <fieldset className="pay-group">
              <legend>Pay using a UPI app</legend>
              <div className="upi-apps">
                {UPI_APPS.map((app) => {
                  const selected = payment.upiApp === app.id;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      className={`upi-app${selected ? ' is-selected' : ''}`}
                      aria-pressed={selected}
                      disabled={disabled}
                      onClick={() => chooseUpiApp(app.id)}
                    >
                      <span
                        className="upi-app__logo"
                        style={{ background: app.color }}
                        aria-hidden="true"
                      >
                        {app.short}
                      </span>
                      <span className="upi-app__name">{app.name}</span>
                      <span className="upi-app__check" aria-hidden="true">
                        {selected && <Check size={13} strokeWidth={3.2} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="pay-divider">
              <span>or pay via UPI ID</span>
            </div>

            <div className="field">
              <label htmlFor="upi-id">UPI ID</label>
              <div className={`input-with-icon${showUpiError ? ' has-error' : ''}`}>
                <span className="input-with-icon__at" aria-hidden="true">
                  @
                </span>
                <input
                  id="upi-id"
                  name="upiId"
                  type="text"
                  placeholder="yourname@bank"
                  value={payment.upiId}
                  onChange={(event) => handleUpiIdChange(event.target.value)}
                  onBlur={() => setFieldTouched('upiId')}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  inputMode="email"
                  maxLength={80}
                  disabled={disabled}
                  aria-invalid={showUpiError}
                  aria-describedby={showUpiError ? 'upi-id-error' : 'upi-id-hint'}
                />
              </div>
              {showUpiError ? (
                <p className="field-error" id="upi-id-error" role="alert">
                  <CircleAlert size={15} strokeWidth={2.3} aria-hidden="true" /> {upiError}
                </p>
              ) : (
                <p className="field-hint" id="upi-id-hint">
                  Format: name@bank, like aarav@okhdfc. Typing a UPI ID deselects the app above.
                </p>
              )}
            </div>

            <div className="demo-tip">
              <Info size={16} strokeWidth={2.2} aria-hidden="true" />
              <p>
                <strong>Demo tip:</strong> use the UPI ID{' '}
                <button
                  type="button"
                  className="inline-code"
                  disabled={disabled}
                  onClick={() => {
                    handleUpiIdChange(FAIL_UPI_ID);
                    setFieldTouched('upiId', true);
                  }}
                >
                  fail@upi
                </button>{' '}
                to see the payment failure and retry flow. No real money moves here.
              </p>
            </div>
          </>
        )}

        {payment.method === 'card' && (
          <>
            <div className="saved-cards">
              <p className="saved-cards__label" id="saved-cards-label">
                Saved cards <span>(demo, masked)</span>
              </p>
              <div className="saved-card-list" role="group" aria-labelledby="saved-cards-label">
                {SAVED_DEMO_CARDS.map((saved) => {
                  const selected = payment.savedCardId === saved.id;
                  return (
                    <button
                      key={saved.id}
                      type="button"
                      className={`saved-card${selected ? ' is-selected' : ''}`}
                      aria-pressed={selected}
                      disabled={disabled}
                      onClick={() => applySavedCard(saved)}
                    >
                      <CardBrandMark network={saved.network} />
                      <span className="saved-card__text">
                        <strong>
                          {saved.issuer} {NETWORK_LABELS[saved.network]}
                        </strong>
                        <small>•••• •••• •••• {saved.last4}</small>
                      </span>
                      <span className="saved-card__check" aria-hidden="true">
                        {selected && <Check size={12} strokeWidth={3.2} />}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="field-hint">
                Picking a demo card fills the form below with published test values so you can
                test all three card networks. Real card details are never stored.
              </p>
            </div>

            <div className="form-grid card-grid">
              <div className="field field--full">
                <label htmlFor="card-number">Card number</label>
                <div
                  className={`input-with-badge${cardErrorVisible('number') ? ' has-error' : ''}`}
                >
                  <input
                    id="card-number"
                    name="cardNumber"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="1234 5678 9012 3456"
                    value={payment.card.number}
                    onChange={(event) => updateCard('number', formatCardNumber(event.target.value))}
                    onBlur={() => onCardBlur('number')}
                    maxLength={19}
                    disabled={disabled}
                    aria-invalid={cardErrorVisible('number')}
                    aria-describedby={cardErrorVisible('number') ? 'card-number-error' : undefined}
                  />
                  <span className="card-network" aria-live="polite">
                    {cardNetwork ? (
                      <>
                        <CardBrandMark network={cardNetwork} />
                        <span className="sr-only">Detected {NETWORK_LABELS[cardNetwork]}</span>
                      </>
                    ) : digitsOnly(payment.card.number).length > 0 ? (
                      <span className="card-network__hint">Visa · MC · RuPay</span>
                    ) : null}
                  </span>
                </div>
                {cardErrorVisible('number') ? (
                  <p className="field-error" id="card-number-error" role="alert">
                    <CircleAlert size={15} strokeWidth={2.3} aria-hidden="true" />{' '}
                    {cardErrors.number}
                  </p>
                ) : (
                  <p className="field-hint">
                    We detect Visa, Mastercard and RuPay as you type.
                  </p>
                )}
              </div>

              <div className="field">
                <label htmlFor="card-expiry">Expiry date</label>
                <input
                  id="card-expiry"
                  name="cardExpiry"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="MM/YY"
                  value={payment.card.expiry}
                  onChange={(event) => updateCard('expiry', formatExpiry(event.target.value))}
                  onBlur={() => onCardBlur('expiry')}
                  maxLength={5}
                  disabled={disabled}
                  aria-invalid={cardErrorVisible('expiry')}
                  aria-describedby={cardErrorVisible('expiry') ? 'card-expiry-error' : undefined}
                />
                {cardErrorVisible('expiry') && (
                  <p className="field-error" id="card-expiry-error" role="alert">
                    <CircleAlert size={15} strokeWidth={2.3} aria-hidden="true" />{' '}
                    {cardErrors.expiry}
                  </p>
                )}
              </div>

              <div className="field">
                <label htmlFor="card-cvv">CVV</label>
                <div className={`input-with-action${cardErrorVisible('cvv') ? ' has-error' : ''}`}>
                  <input
                    id="card-cvv"
                    name="cardCvv"
                    type={showCvv ? 'text' : 'password'}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="3 digits"
                    value={payment.card.cvv}
                    onChange={(event) =>
                      updateCard('cvv', digitsOnly(event.target.value).slice(0, 3))
                    }
                    onBlur={() => onCardBlur('cvv')}
                    maxLength={3}
                    disabled={disabled}
                    aria-invalid={cardErrorVisible('cvv')}
                    aria-describedby={cardErrorVisible('cvv') ? 'card-cvv-error' : 'card-cvv-hint'}
                  />
                  <button
                    type="button"
                    className="input-action"
                    aria-label={showCvv ? 'Hide CVV' : 'Show CVV'}
                    aria-pressed={showCvv}
                    onClick={() => setShowCvv((value) => !value)}
                    disabled={disabled}
                  >
                    {showCvv ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {cardErrorVisible('cvv') ? (
                  <p className="field-error" id="card-cvv-error" role="alert">
                    <CircleAlert size={15} strokeWidth={2.3} aria-hidden="true" />{' '}
                    {cardErrors.cvv}
                  </p>
                ) : (
                  <p className="field-hint" id="card-cvv-hint">
                    3 digits on the back of your card.
                  </p>
                )}
              </div>

              <div className="field field--full">
                <label htmlFor="card-name">Name on card</label>
                <input
                  id="card-name"
                  name="cardName"
                  type="text"
                  autoComplete="off"
                  placeholder="e.g. AARAV SHARMA"
                  value={payment.card.name}
                  onChange={(event) => updateCard('name', event.target.value.toUpperCase())}
                  onBlur={() => onCardBlur('name')}
                  maxLength={50}
                  disabled={disabled}
                  aria-invalid={cardErrorVisible('name')}
                  aria-describedby={cardErrorVisible('name') ? 'card-name-error' : undefined}
                />
                {cardErrorVisible('name') && (
                  <p className="field-error" id="card-name-error" role="alert">
                    <CircleAlert size={15} strokeWidth={2.3} aria-hidden="true" /> {cardErrors.name}
                  </p>
                )}
              </div>
            </div>

            <p className="card-trust">
              <ShieldCheck size={16} strokeWidth={2.2} aria-hidden="true" /> Demo only — do not
              enter a real card number, expiry or CVV.
            </p>
          </>
        )}

        {payment.method === 'netbanking' && (
          <>
            <fieldset className="pay-group">
              <legend>Popular banks</legend>
              <div className="bank-picks">
                {POPULAR_BANKS.map((bank) => {
                  const selected = payment.bankId === bank.id;
                  return (
                    <button
                      key={bank.id}
                      type="button"
                      className={`bank-pick${selected ? ' is-selected' : ''}`}
                      aria-pressed={selected}
                      disabled={disabled}
                      onClick={() => onChange({ ...payment, method: 'netbanking', bankId: bank.id })}
                    >
                      <span
                        className="bank-pick__logo"
                        style={{ background: bank.color }}
                        aria-hidden="true"
                      >
                        {bank.short}
                      </span>
                      <span className="bank-pick__name">{bank.name}</span>
                      <span className="bank-pick__check" aria-hidden="true">
                        {selected && <Check size={13} strokeWidth={3.2} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="pay-divider">
              <span>or choose from all banks</span>
            </div>

            <div className="field">
              <label htmlFor="bank-select">All banks</label>
              <div className="select-native">
                <Landmark size={17} strokeWidth={2.2} aria-hidden="true" />
                <select
                  id="bank-select"
                  name="bank"
                  value={payment.bankId ?? ''}
                  disabled={disabled}
                  onChange={(event) =>
                    onChange({
                      ...payment,
                      method: 'netbanking',
                      bankId: event.target.value || null,
                    })
                  }
                >
                  <option value="">Select your bank</option>
                  {ALL_BANKS.map((bank) => (
                    <option key={bank.id} value={bank.id}>
                      {bank.name}
                    </option>
                  ))}
                </select>
              </div>
              {selectedBank ? (
                <p className="field-success">
                  <Check size={15} strokeWidth={2.6} aria-hidden="true" /> {selectedBank.name}{' '}
                  selected. You'll approve the payment on your bank's page (mock).
                </p>
              ) : (
                <p className="field-hint">
                  Pick a bank to continue. You'll be taken to your bank's page to approve the
                  payment (mock).
                </p>
              )}
            </div>
          </>
        )}

        {payment.method === 'cod' && (
          <div className={`cod-card${codAllowed ? '' : ' is-unavailable'}`}>
            <span className="cod-card__icon" aria-hidden="true">
              <Banknote size={26} strokeWidth={2} />
            </span>
            <div>
              {codAllowed ? (
                <>
                  <h3>Pay {formatINR(amountPayable)} when it arrives.</h3>
                  <p>
                    Keep cash or a UPI app handy at delivery. Please keep exact change so our
                    delivery partner can be on their way quickly.
                  </p>
                  <span className="cod-card__badge">
                    <Check size={13} strokeWidth={3} aria-hidden="true" /> Available on this order
                  </span>
                </>
              ) : (
                  <>
                    <h3>Cash on Delivery isn't available for this order.</h3>
                    <p>
                      COD is only offered on orders under {formatINR(5000)}. Your order total is{' '}
                      {formatINR(amountPayable)} — please pick UPI, card or net banking instead.
                    </p>
                  </>
                )}
            </div>
          </div>
        )}

        {payment.method === 'cod' && codAllowed && (
          <p className="card-trust">
            <Info size={16} strokeWidth={2.2} aria-hidden="true" /> You'll pay {formatINR(amountPayable)}{' '}
            at your doorstep. No payment is collected on this page.
          </p>
        )}
      </div>
    </div>
  );
}

function CardBrandMark({ network }: { network: 'visa' | 'mastercard' | 'rupay' }) {
  if (network === 'visa') {
    return (
      <span className="card-brand card-brand--visa" aria-hidden="true">
        VISA
      </span>
    );
  }
  if (network === 'mastercard') {
    return (
      <span className="card-brand card-brand--mastercard" aria-hidden="true">
        <i />
        <i />
      </span>
    );
  }
  return (
    <span className="card-brand card-brand--rupay" aria-hidden="true">
      RuPay
    </span>
  );
}
