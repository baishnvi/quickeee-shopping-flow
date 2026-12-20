import { COUPONS, findCoupon } from '../data/coupons';
import type { Coupon, CouponEvaluation } from '../types';
import { formatDate, formatINR, parseISODate } from './format';

/** Coupons are valid through 23:59:59.999 on their expiry date (local time). */
export function expiryEnd(expiry: string): Date {
  const date = parseISODate(expiry);
  date.setHours(23, 59, 59, 999);
  return date;
}

export function isExpired(expiry: string, now: Date = new Date()): boolean {
  return now.getTime() > expiryEnd(expiry).getTime();
}

/**
 * Evaluates one coupon against the merchandise subtotal (after product
 * discounts, before delivery). This is the single source of truth used by the
 * bag, coupons screen and checkout.
 */
export function evaluateCoupon(coupon: Coupon, subtotal: number, now: Date = new Date()): CouponEvaluation {
  const safeSubtotal = Math.max(0, Math.round(subtotal));

  if (isExpired(coupon.expiry, now)) {
    return {
      coupon,
      eligible: false,
      status: 'expired',
      discount: 0,
      shortfall: 0,
      reason: `Expired on ${formatDate(coupon.expiry)}`,
    };
  }

  if (safeSubtotal < coupon.minOrder) {
    const shortfall = coupon.minOrder - safeSubtotal;
    return {
      coupon,
      eligible: false,
      status: 'min-order',
      discount: 0,
      shortfall,
      reason: `Add ${formatINR(shortfall)} more to unlock`,
    };
  }

  let discount =
    coupon.type === 'flat'
      ? coupon.value
      : Math.round((safeSubtotal * coupon.value) / 100);

  if (coupon.type === 'percentage' && coupon.maxDiscount != null) {
    discount = Math.min(discount, coupon.maxDiscount);
  }

  discount = Math.max(0, Math.min(discount, safeSubtotal));

  return {
    coupon,
    eligible: true,
    status: 'available',
    discount,
    shortfall: 0,
    reason: null,
  };
}

export function evaluateAllCoupons(subtotal: number, now: Date = new Date()): CouponEvaluation[] {
  return COUPONS.map((coupon) => evaluateCoupon(coupon, subtotal, now));
}

/** Splits coupons into Available and Unavailable. Available is sorted by the
 * biggest saving first; unavailable keeps a stable, useful order. */
export function splitCoupons(
  subtotal: number,
  now: Date = new Date(),
): { available: CouponEvaluation[]; unavailable: CouponEvaluation[] } {
  const all = evaluateAllCoupons(subtotal, now);
  const available = all
    .filter((entry) => entry.eligible)
    .sort((a, b) => b.discount - a.discount);
  const unavailable = all.filter((entry) => !entry.eligible);
  return { available, unavailable };
}

/** The eligible coupon that saves the most right now (null when none apply). */
export function findBestCoupon(subtotal: number, now: Date = new Date()): CouponEvaluation | null {
  const { available } = splitCoupons(subtotal, now);
  return available[0] ?? null;
}

/** Evaluates a manually typed code, including "not found" feedback. */
export interface CouponCodeResult {
  normalized: string;
  evaluation: CouponEvaluation | null;
  error: string | null;
}

export function validateCouponCode(input: string, subtotal: number, now: Date = new Date()): CouponCodeResult {
  const normalized = input.trim().toUpperCase();
  if (!normalized) {
    return { normalized, evaluation: null, error: 'Enter a coupon code first.' };
  }
  const coupon = findCoupon(normalized);
  if (!coupon) {
    return {
      normalized,
      evaluation: null,
      error: `“${normalized}” isn't a valid coupon code. Check the spelling and try again.`,
    };
  }
  const evaluation = evaluateCoupon(coupon, subtotal, now);
  if (!evaluation.eligible) {
    return { normalized, evaluation, error: evaluation.reason ?? 'This coupon cannot be applied right now.' };
  }
  return { normalized, evaluation, error: null };
}

/** Short punchy value shown on the coupon ticket stub, e.g. "15% OFF". */
export function couponHeadline(coupon: Coupon): string {
  return coupon.type === 'flat' ? `${formatINR(coupon.value)} OFF` : `${coupon.value}% OFF`;
}

/** Smaller qualifier line, e.g. "up to ₹300" or "flat ₹200 off". */
export function couponSubline(coupon: Coupon): string {
  if (coupon.type === 'flat') return 'flat discount';
  return coupon.maxDiscount ? `up to ${formatINR(coupon.maxDiscount)}` : 'sitewide';
}
