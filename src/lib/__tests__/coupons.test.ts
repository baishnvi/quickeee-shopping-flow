import { describe, expect, it } from 'vitest';
import { COUPONS, findCoupon } from '../../data/coupons';
import type { Coupon } from '../../types';
import {
  couponHeadline,
  couponSubline,
  evaluateAllCoupons,
  evaluateCoupon,
  expiryEnd,
  findBestCoupon,
  isExpired,
  splitCoupons,
  validateCouponCode,
} from '../coupons';

const JUNE_2026 = new Date(2026, 5, 15, 12, 0, 0);

const flatCoupon = (overrides: Partial<Coupon> = {}): Coupon => ({
  code: 'TESTFLAT',
  type: 'flat',
  value: 200,
  minOrder: 0,
  expiry: '2030-01-01',
  title: 'Test flat',
  description: 'Test',
  theme: 'lime',
  terms: [],
  ...overrides,
});

describe('coupon catalogue', () => {
  it('has at least five coupons, mixing flat and capped percentage offers', () => {
    expect(COUPONS.length).toBeGreaterThanOrEqual(5);
    const percentage = COUPONS.filter((coupon) => coupon.type === 'percentage');
    const flat = COUPONS.filter((coupon) => coupon.type === 'flat');
    expect(percentage.length).toBeGreaterThanOrEqual(2);
    expect(flat.length).toBeGreaterThanOrEqual(2);
    percentage.forEach((coupon) => {
      expect(coupon.maxDiscount).toBeGreaterThan(0);
    });
  });

  it('gives every coupon a code, title, description, min order, expiry and terms', () => {
    const codes = new Set<string>();
    for (const coupon of COUPONS) {
      expect(coupon.code).toMatch(/^[A-Z0-9]+$/);
      expect(codes.has(coupon.code)).toBe(false);
      codes.add(coupon.code);
      expect(coupon.title.length).toBeGreaterThan(2);
      expect(coupon.description.length).toBeGreaterThan(10);
      expect(coupon.minOrder).toBeGreaterThanOrEqual(0);
      expect(coupon.expiry).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(coupon.terms.length).toBeGreaterThan(0);
      expect(coupon.value).toBeGreaterThan(0);
    }
  });

  it('looks up codes case-insensitively and ignores whitespace', () => {
    expect(findCoupon('nimbu10')?.code).toBe('NIMBU10');
    expect(findCoupon('  tangy200  ')?.code).toBe('TANGY200');
    expect(findCoupon('NOPE')).toBeUndefined();
  });

  it('includes one deliberately expired coupon so the unavailable state is demonstrable', () => {
    const sorry = findCoupon('SORRY50');
    expect(sorry).toBeDefined();
    expect(isExpired(sorry!.expiry, JUNE_2026)).toBe(true);
    expect(isExpired(findCoupon('NIMBU10')!.expiry, JUNE_2026)).toBe(false);
  });
});

describe('expiry boundary', () => {
  it('treats coupons as valid through 23:59:59.999 on the expiry date', () => {
    const end = expiryEnd('2028-12-31');
    expect(end.getFullYear()).toBe(2028);
    expect(end.getMonth()).toBe(11);
    expect(end.getDate()).toBe(31);
    expect(end.getHours()).toBe(23);
    expect(end.getMinutes()).toBe(59);
    expect(end.getSeconds()).toBe(59);
    expect(end.getMilliseconds()).toBe(999);

    expect(isExpired('2028-12-31', new Date(2028, 11, 31, 23, 59, 59, 999))).toBe(false);
    expect(isExpired('2028-12-31', new Date(2029, 0, 1, 0, 0, 0, 0))).toBe(true);
    expect(isExpired('2028-12-31', new Date(2028, 11, 31, 12, 0, 0))).toBe(false);
  });
});

describe('evaluateCoupon', () => {
  const nimbu10 = findCoupon('NIMBU10')!; // 10% capped at ₹150, min ₹499
  const tangy200 = findCoupon('TANGY200')!; // flat ₹200, min ₹999
  const bigsip = findCoupon('BIGSIP')!; // 15% capped at ₹300, min ₹1,499
  const home20 = findCoupon('HOME20')!; // 20% capped at ₹500, min ₹2,499
  const sorry50 = findCoupon('SORRY50')!; // expired 2025-12-31

  it('reports an expired coupon with its expiry date', () => {
    const result = evaluateCoupon(sorry50, 1000, JUNE_2026);
    expect(result).toMatchObject({
      eligible: false,
      status: 'expired',
      discount: 0,
      shortfall: 0,
      reason: 'Expired on 31 Dec 2025',
    });
  });

  it('reports the shortfall needed to unlock a coupon', () => {
    const result = evaluateCoupon(tangy200, 759, JUNE_2026);
    expect(result).toMatchObject({
      eligible: false,
      status: 'min-order',
      discount: 0,
      shortfall: 240,
      reason: 'Add ₹240 more to unlock',
    });

    const oneRupeeShort = evaluateCoupon(nimbu10, 498, JUNE_2026);
    expect(oneRupeeShort.shortfall).toBe(1);
    expect(oneRupeeShort.reason).toBe('Add ₹1 more to unlock');
  });

  it('treats the minimum order as inclusive', () => {
    expect(evaluateCoupon(nimbu10, 499, JUNE_2026).eligible).toBe(true);
    expect(evaluateCoupon(tangy200, 999, JUNE_2026).eligible).toBe(true);
    expect(evaluateCoupon(bigsip, 1499, JUNE_2026).eligible).toBe(true);
  });

  it('rounds percentage discounts to the nearest rupee and applies caps', () => {
    // 499 × 10% = 49.9 → 50
    expect(evaluateCoupon(nimbu10, 499, JUNE_2026).discount).toBe(50);
    expect(evaluateCoupon(nimbu10, 1000, JUNE_2026).discount).toBe(100);
    expect(evaluateCoupon(nimbu10, 1500, JUNE_2026).discount).toBe(150);
    // 1499 × 15% = 224.85 → 225 (under the ₹300 cap)
    expect(evaluateCoupon(bigsip, 1499, JUNE_2026).discount).toBe(225);
    // 3198 × 15% = 479.7 → 480 → capped at 300
    expect(evaluateCoupon(bigsip, 3198, JUNE_2026).discount).toBe(300);
    // 2499 × 20% = 499.8 → 500, exactly at the cap
    expect(evaluateCoupon(home20, 2499, JUNE_2026).discount).toBe(500);
    expect(evaluateCoupon(home20, 5000, JUNE_2026).discount).toBe(500);
  });

  it('applies flat discounts in full when eligible', () => {
    const result = evaluateCoupon(tangy200, 999, JUNE_2026);
    expect(result).toMatchObject({
      eligible: true,
      status: 'available',
      discount: 200,
      shortfall: 0,
      reason: null,
    });
  });

  it('never discounts more than the subtotal', () => {
    expect(evaluateCoupon(flatCoupon({ value: 200 }), 120, JUNE_2026)).toMatchObject({
      eligible: true,
      discount: 120,
    });
    expect(evaluateCoupon(flatCoupon({ value: 400 }), 0, JUNE_2026).discount).toBe(0);
    expect(evaluateCoupon(flatCoupon({ value: 400 }), -50, JUNE_2026).discount).toBe(0);
  });

  it('rounds fractional subtotals before calculating', () => {
    expect(evaluateCoupon(nimbu10, 1000.4, JUNE_2026).discount).toBe(100);
  });
});

describe('evaluateAllCoupons / splitCoupons / findBestCoupon', () => {
  it('evaluates every coupon', () => {
    const all = evaluateAllCoupons(1000, JUNE_2026);
    expect(all).toHaveLength(COUPONS.length);
  });

  it('on a ₹1,000 bag unlocks TANGY200, NIMBU10 and WEEKEND100, best saving first', () => {
    const { available, unavailable } = splitCoupons(1000, JUNE_2026);
    expect(available.map((entry) => entry.coupon.code)).toEqual([
      'TANGY200',
      'NIMBU10',
      'WEEKEND100',
    ]);
    expect(available.map((entry) => entry.discount)).toEqual([200, 100, 100]);
    expect(available.every((entry) => entry.eligible)).toBe(true);
    expect(unavailable.every((entry) => !entry.eligible)).toBe(true);
    expect(unavailable.map((entry) => entry.coupon.code)).toEqual([
      'BIGSIP',
      'HOME20',
      'LOYALTY250',
      'SORRY50',
    ]);
  });

  it('on a tiny ₹200 bag puts every coupon in unavailable with useful reasons', () => {
    const { available, unavailable } = splitCoupons(200, JUNE_2026);
    expect(available).toHaveLength(0);
    const nimbu = unavailable.find((entry) => entry.coupon.code === 'NIMBU10')!;
    expect(nimbu.reason).toBe('Add ₹299 more to unlock');
    const weekend = unavailable.find((entry) => entry.coupon.code === 'WEEKEND100')!;
    expect(weekend.reason).toBe('Add ₹599 more to unlock');
    const sorry = unavailable.find((entry) => entry.coupon.code === 'SORRY50')!;
    expect(sorry.status).toBe('expired');
  });

  it('on a large ₹3,500 bag picks HOME20 as the best offer', () => {
    const { available } = splitCoupons(3500, JUNE_2026);
    expect(available[0].coupon.code).toBe('HOME20');
    expect(available[0].discount).toBe(500);
    expect(findBestCoupon(3500, JUNE_2026)?.coupon.code).toBe('HOME20');
    // Every active coupon is unlocked; only the expired one is unavailable.
    expect(available).toHaveLength(COUPONS.length - 1);
  });

  it('returns null for the best coupon when nothing is eligible', () => {
    expect(findBestCoupon(0, JUNE_2026)).toBeNull();
  });
});

describe('validateCouponCode — manual entry', () => {
  it('asks for a code when the input is blank', () => {
    const result = validateCouponCode('   ', 1000, JUNE_2026);
    expect(result).toEqual({
      normalized: '',
      evaluation: null,
      error: 'Enter a coupon code first.',
    });
  });

  it('rejects unknown codes with a clear message', () => {
    const result = validateCouponCode('  save50 ', 1000, JUNE_2026);
    expect(result.normalized).toBe('SAVE50');
    expect(result.evaluation).toBeNull();
    expect(result.error).toBe(
      '“SAVE50” isn\'t a valid coupon code. Check the spelling and try again.',
    );
  });

  it('normalizes lowercase input and accepts eligible codes', () => {
    const result = validateCouponCode('nimbu10', 1000, JUNE_2026);
    expect(result.normalized).toBe('NIMBU10');
    expect(result.error).toBeNull();
    expect(result.evaluation?.eligible).toBe(true);
    expect(result.evaluation?.discount).toBe(100);
  });

  it('explains why a known code cannot be used yet', () => {
    const belowMin = validateCouponCode('TANGY200', 759, JUNE_2026);
    expect(belowMin.error).toBe('Add ₹240 more to unlock');
    expect(belowMin.evaluation?.status).toBe('min-order');

    const expired = validateCouponCode('SORRY50', 1000, JUNE_2026);
    expect(expired.error).toBe('Expired on 31 Dec 2025');
    expect(expired.evaluation?.status).toBe('expired');
  });
});

describe('ticket copy helpers', () => {
  it('builds punchy stub headlines and sublines', () => {
    expect(couponHeadline(findCoupon('NIMBU10')!)).toBe('10% OFF');
    expect(couponHeadline(findCoupon('TANGY200')!)).toBe('₹200 OFF');
    expect(couponHeadline(findCoupon('HOME20')!)).toBe('20% OFF');
    expect(couponSubline(findCoupon('NIMBU10')!)).toBe('up to ₹150');
    expect(couponSubline(findCoupon('BIGSIP')!)).toBe('up to ₹300');
    expect(couponSubline(findCoupon('TANGY200')!)).toBe('flat discount');
  });
});
