import type { LastPayment, PaymentMethod, UpiAppId } from '../types';
import { formatINR } from './format';
import { COD_LIMIT } from './pricing';

export const UPI_ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._-]{1,62}@[a-zA-Z]{2,32}$/;
export const FAIL_UPI_ID = 'fail@upi';

export interface UpiApp {
  id: UpiAppId;
  name: string;
  short: string;
  color: string;
}

export const UPI_APPS: UpiApp[] = [
  { id: 'gpay', name: 'Google Pay', short: 'G', color: '#1A73E8' },
  { id: 'phonepe', name: 'PhonePe', short: 'पे', color: '#5F259F' },
  { id: 'paytm', name: 'Paytm', short: 'P', color: '#00BAF2' },
];

export interface Bank {
  id: string;
  name: string;
  short: string;
  color: string;
}

export const POPULAR_BANKS: Bank[] = [
  { id: 'hdfc', name: 'HDFC Bank', short: 'H', color: '#004C8F' },
  { id: 'icici', name: 'ICICI Bank', short: 'I', color: '#F58220' },
  { id: 'sbi', name: 'State Bank of India', short: 'S', color: '#22409A' },
  { id: 'axis', name: 'Axis Bank', short: 'A', color: '#97144D' },
];

export const ALL_BANKS: Bank[] = [
  ...POPULAR_BANKS,
  { id: 'kotak', name: 'Kotak Mahindra Bank', short: 'K', color: '#ED1C24' },
  { id: 'idfc', name: 'IDFC FIRST Bank', short: 'ID', color: '#9D1D27' },
  { id: 'yes', name: 'YES Bank', short: 'Y', color: '#00518F' },
  { id: 'pnb', name: 'Punjab National Bank', short: 'P', color: '#B0232A' },
  { id: 'bob', name: 'Bank of Baroda', short: 'B', color: '#F15A22' },
  { id: 'canara', name: 'Canara Bank', short: 'C', color: '#0055A5' },
  { id: 'union', name: 'Union Bank of India', short: 'U', color: '#005B9F' },
  { id: 'indusind', name: 'IndusInd Bank', short: 'IN', color: '#9B1B30' },
  { id: 'federal', name: 'Federal Bank', short: 'F', color: '#005F9E' },
  { id: 'au', name: 'AU Small Finance Bank', short: 'AU', color: '#7A1E48' },
];

export interface PaymentOption {
  id: PaymentMethod;
  name: string;
  caption: string;
}

export const PAYMENT_OPTIONS: PaymentOption[] = [
  { id: 'upi', name: 'UPI', caption: 'Apps or UPI ID' },
  { id: 'card', name: 'Card', caption: 'Visa, Mastercard, RuPay' },
  { id: 'netbanking', name: 'Net Banking', caption: 'All major banks' },
  { id: 'cod', name: 'Cash on Delivery', caption: 'Under ₹5,000' },
];

/* ------------------------------- UPI ------------------------------------ */

export function normalizeUpiId(value: string): string {
  return value.trim().toLowerCase();
}

export function validateUpiId(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Enter your UPI ID to pay with this option.';
  if (!UPI_ID_PATTERN.test(trimmed)) {
    return "That UPI ID doesn't look right. Try a format like aarav@okhdfc.";
  }
  return null;
}

/** The mock failure path: fail@upi is valid in format but always declines. */
export function isFailureUpiId(value: string): boolean {
  return normalizeUpiId(value) === FAIL_UPI_ID;
}

/* ------------------------------- Cards ---------------------------------- */

export type CardNetwork = 'visa' | 'mastercard' | 'rupay';

export const NETWORK_LABELS: Record<CardNetwork, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  rupay: 'RuPay',
};

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

/** Group card digits in fours, capped at 16 digits. */
export function formatCardNumber(value: string): string {
  return digitsOnly(value)
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function cardLast4(value: string): string {
  return digitsOnly(value).slice(-4);
}

export function detectCardNetwork(cardNumber: string): CardNetwork | null {
  const digits = digitsOnly(cardNumber);
  if (!digits) return null;

  if (digits.startsWith('4')) return 'visa';

  const firstTwo = Number(digits.slice(0, 2));
  if (digits.startsWith('5') && firstTwo >= 51 && firstTwo <= 55) return 'mastercard';

  if (digits.length >= 4) {
    const firstFour = Number(digits.slice(0, 4));
    if (firstFour >= 2221 && firstFour <= 2720) return 'mastercard';
  }

  if (/^(60|65|81|82|508)/.test(digits)) return 'rupay';

  return null;
}

export function luhnCheck(cardNumber: string): boolean {
  const digits = digitsOnly(cardNumber);
  if (digits.length < 12) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

export function validateCardNumber(value: string): string | null {
  const digits = digitsOnly(value);
  if (!digits) return 'Enter your card number.';
  if (digits.length < 16) return 'Enter the complete 16-digit card number.';
  if (!luhnCheck(digits)) return "This card number doesn't look right. Please check the digits.";
  if (!detectCardNetwork(digits)) return 'We accept Visa, Mastercard and RuPay cards only.';
  return null;
}

/** MM/YY with an automatic slash after the month. */
export function formatExpiry(value: string): string {
  const digits = digitsOnly(value).slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function validateExpiry(value: string, now: Date = new Date()): string | null {
  const digits = digitsOnly(value);
  if (!digits) return 'Enter the expiry date.';
  if (digits.length < 4) return 'Use MM/YY format, for example 08/30.';
  const month = Number(digits.slice(0, 2));
  const year = 2000 + Number(digits.slice(2, 4));
  if (month < 1 || month > 12) return "That month doesn't exist. Use 01 to 12.";
  // Day 0 of the next month is the last day of the expiry month.
  const lastDay = new Date(year, month, 0, 23, 59, 59, 999);
  if (lastDay.getTime() < now.getTime()) return 'This card has expired. Try another card.';
  return null;
}

export function validateCvv(value: string): string | null {
  const digits = digitsOnly(value);
  if (!digits) return 'Enter the CVV.';
  if (digits.length !== 3) return 'CVV is the 3-digit code on the back of your card.';
  return null;
}

export function validateCardholderName(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Enter the name on your card.';
  if (trimmed.length < 3 || !/^[a-zA-Z][a-zA-Z .'-]*$/.test(trimmed)) {
    return 'Enter the name as printed on your card.';
  }
  return null;
}

export interface CardValues {
  number: string;
  expiry: string;
  cvv: string;
  name: string;
}

export type CardErrors = Partial<Record<keyof CardValues, string>>;

export function validateCard(values: CardValues, now: Date = new Date()): CardErrors {
  const errors: CardErrors = {};
  const number = validateCardNumber(values.number);
  if (number) errors.number = number;
  const expiry = validateExpiry(values.expiry, now);
  if (expiry) errors.expiry = expiry;
  const cvv = validateCvv(values.cvv);
  if (cvv) errors.cvv = cvv;
  const name = validateCardholderName(values.name);
  if (name) errors.name = name;
  return errors;
}

export interface SavedDemoCard {
  id: string;
  issuer: string;
  network: CardNetwork;
  last4: string;
  number: string;
  expiry: string;
  cvv: string;
  name: string;
}

/**
 * Mock, published test cards. They are only used to demonstrate saved-card
 * behaviour and network detection; real card details are never stored.
 */
export const SAVED_DEMO_CARDS: SavedDemoCard[] = [
  {
    id: 'demo-visa',
    issuer: 'HDFC Bank',
    network: 'visa',
    last4: '4242',
    number: '4242 4242 4242 4242',
    expiry: '12/34',
    cvv: '123',
    name: 'AARAV SHARMA',
  },
  {
    id: 'demo-mastercard',
    issuer: 'ICICI Bank',
    network: 'mastercard',
    last4: '4444',
    number: '5555 5555 5555 4444',
    expiry: '09/33',
    cvv: '737',
    name: 'AARAV SHARMA',
  },
  {
    id: 'demo-rupay',
    issuer: 'SBI',
    network: 'rupay',
    last4: '0002',
    number: '6070 0000 0000 0002',
    expiry: '06/32',
    cvv: '456',
    name: 'AARAV SHARMA',
  },
];

/* --------------------------- Payment labels ------------------------------ */

export function upiAppById(id: UpiAppId | undefined): UpiApp | undefined {
  return UPI_APPS.find((app) => app.id === id);
}

export function bankById(id: string | undefined): Bank | undefined {
  return ALL_BANKS.find((bank) => bank.id === id);
}

export function codCaption(amountPayable: number): string {
  return amountPayable >= COD_LIMIT
    ? `COD is unavailable for orders of ${formatINR(COD_LIMIT)} or more`
    : 'Pay in cash when your order arrives';
}

/* -------------------------- Checkout payment state ----------------------- */

export interface PaymentState {
  method: PaymentMethod;
  /** Selected UPI app; null when the shopper is typing a UPI ID instead. */
  upiApp: UpiAppId | null;
  upiId: string;
  card: CardValues;
  /** Which demo saved card (if any) filled the card form. Never persisted. */
  savedCardId: string | null;
  bankId: string | null;
}

export const EMPTY_CARD: CardValues = { number: '', expiry: '', cvv: '', name: '' };

export function isCodAllowed(amountPayable: number, hasItems = true): boolean {
  return hasItems && Number.isFinite(amountPayable) && amountPayable >= 0 && amountPayable < COD_LIMIT;
}

/**
 * Restores the shopper's last used *method* (never card or UPI ID values).
 * COD falls back to UPI when the order is ₹5,000 or more.
 */
export function createInitialPaymentState(
  lastPayment: LastPayment | null,
  amountPayable: number,
): PaymentState {
  const base: PaymentState = {
    method: 'upi',
    upiApp: null,
    upiId: '',
    card: { ...EMPTY_CARD },
    savedCardId: null,
    bankId: null,
  };
  if (!lastPayment) return base;

  if (lastPayment.method === 'upi') {
    const app = upiAppById(lastPayment.upiApp);
    return { ...base, method: 'upi', upiApp: app?.id ?? null };
  }
  if (lastPayment.method === 'netbanking') {
    const bank = bankById(lastPayment.bankId);
    return { ...base, method: 'netbanking', bankId: bank?.id ?? null };
  }
  if (lastPayment.method === 'cod') {
    return isCodAllowed(amountPayable)
      ? { ...base, method: 'cod' }
      : { ...base, method: 'upi' };
  }
  return { ...base, method: 'card' };
}

/** Pay stays disabled until the chosen method is fully valid. */
export function isPaymentValid(
  payment: PaymentState,
  amountPayable: number,
  hasItems = true,
): boolean {
  switch (payment.method) {
    case 'upi':
      return (
        payment.upiApp !== null ||
        (payment.upiId.trim() !== '' && validateUpiId(payment.upiId) === null)
      );
    case 'card':
      return Object.keys(validateCard(payment.card)).length === 0;
    case 'netbanking':
      return bankById(payment.bankId ?? '') !== undefined;
    case 'cod':
      return isCodAllowed(amountPayable, hasItems);
    default:
      return false;
  }
}

/** What we remember for next time: only the method and non-sensitive choices. */
export function toLastPayment(payment: PaymentState): LastPayment {
  if (payment.method === 'upi') {
    return payment.upiApp
      ? { method: 'upi', upiApp: payment.upiApp }
      : { method: 'upi' };
  }
  if (payment.method === 'netbanking') {
    return payment.bankId
      ? { method: 'netbanking', bankId: payment.bankId }
      : { method: 'netbanking' };
  }
  return { method: payment.method };
}

/** Human-readable label stored on the order and shown on the success screen. */
export function describePayment(payment: PaymentState): string {
  switch (payment.method) {
    case 'upi': {
      if (payment.upiApp) {
        return `UPI · ${upiAppById(payment.upiApp)?.name ?? 'UPI app'}`;
      }
      return `UPI · ${normalizeUpiId(payment.upiId)}`;
    }
    case 'card': {
      const network = detectCardNetwork(payment.card.number);
      const label = network ? NETWORK_LABELS[network] : 'Card';
      return `${label} · •••• ${cardLast4(payment.card.number)}`;
    }
    case 'netbanking':
      return `Net Banking · ${bankById(payment.bankId ?? '')?.name ?? 'Bank'}`;
    case 'cod':
      return 'Cash on Delivery';
    default:
      return 'Payment';
  }
}

/** The documented mock failure path: typing fail@upi as the UPI ID declines. */
export function shouldFailPayment(payment: PaymentState): boolean {
  return payment.method === 'upi' && payment.upiApp === null && isFailureUpiId(payment.upiId);
}
