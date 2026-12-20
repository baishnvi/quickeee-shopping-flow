import { describe, expect, it } from 'vitest';
import type { BagLine } from '../../types';
import {
  COD_LIMIT,
  DELIVERY_FEE,
  FREE_DELIVERY_THRESHOLD,
  MAX_QTY_PER_LINE,
  calculateQuote,
  isCodEligible,
} from '../pricing';

/** A fixed "now" so coupon expiry never makes the suite time-dependent. */
const NOW = new Date(2026, 5, 15, 12, 0, 0);

const candle = (quantity = 1): BagLine => ({
  productId: 'dhoop-chhaon-candle',
  variantId: 'wild-fig',
  quantity,
});
const chaiSet2 = (quantity = 1): BagLine => ({
  productId: 'chai-chaupal-cup-set',
  variantId: 'set-of-2',
  quantity,
});
const chaiSet4 = (quantity = 1): BagLine => ({
  productId: 'chai-chaupal-cup-set',
  variantId: 'set-of-4',
  quantity,
});
const planter = (quantity = 1): BagLine => ({
  productId: 'tota-ceramic-planter',
  variantId: 'cream',
  quantity,
});
const stickyNotes = (quantity = 1): BagLine => ({
  productId: 'eureka-sticky-notes',
  variantId: 'lime-pop',
  quantity,
});

describe('constants', () => {
  it('exposes the assignment rules', () => {
    expect(FREE_DELIVERY_THRESHOLD).toBe(999);
    expect(DELIVERY_FEE).toBe(49);
    expect(COD_LIMIT).toBe(5000);
    expect(MAX_QTY_PER_LINE).toBe(10);
  });
});

describe('isCodEligible — strictly under ₹5,000', () => {
  it.each([
    [0, true],
    [4999, true],
    [4999.99, true],
    [5000, false],
    [5001, false],
    [12499, false],
  ])('%i => %s', (amount, expected) => {
    expect(isCodEligible(amount)).toBe(expected);
  });

  it('rejects negative and non-finite amounts', () => {
    expect(isCodEligible(-1)).toBe(false);
    expect(isCodEligible(Number.NaN)).toBe(false);
    expect(isCodEligible(Number.POSITIVE_INFINITY)).toBe(false);
  });
});

describe('calculateQuote — empty bag', () => {
  it('is all zeros and ignores any coupon code', () => {
    const quote = calculateQuote([], 'NIMBU10', NOW);
    expect(quote.lines).toEqual([]);
    expect(quote.lineCount).toBe(0);
    expect(quote.totalItems).toBe(0);
    expect(quote.totalMrp).toBe(0);
    expect(quote.subtotal).toBe(0);
    expect(quote.productDiscount).toBe(0);
    expect(quote.appliedCoupon).toBeNull();
    expect(quote.couponDiscount).toBe(0);
    expect(quote.deliveryFee).toBe(0);
    expect(quote.amountPayable).toBe(0);
    expect(quote.totalSavings).toBe(0);
    expect(quote.qualifiesForFreeDelivery).toBe(false);
    expect(quote.amountForFreeDelivery).toBe(0);
    expect(quote.codAvailable).toBe(false);
  });
});

describe('calculateQuote — pricing and delivery', () => {
  it('adds ₹49 delivery and reports the gap below ₹999', () => {
    const quote = calculateQuote([candle()], null, NOW);
    expect(quote.lines).toHaveLength(1);
    expect(quote.totalMrp).toBe(899);
    expect(quote.subtotal).toBe(649);
    expect(quote.productDiscount).toBe(250);
    expect(quote.qualifiesForFreeDelivery).toBe(false);
    expect(quote.deliveryFee).toBe(49);
    expect(quote.amountForFreeDelivery).toBe(350);
    expect(quote.amountPayable).toBe(698);
    expect(quote.totalSavings).toBe(250);
    expect(quote.codAvailable).toBe(true);
  });

  it('charges delivery at ₹998 (one rupee short of free)', () => {
    const quote = calculateQuote(
      [
        { productId: 'kalam-journal', variantId: 'dotted', quantity: 1 },
        { productId: 'dip-dip-body-lotion', variantId: '200ml', quantity: 1 },
      ],
      null,
      NOW,
    );
    expect(quote.subtotal).toBe(998);
    expect(quote.qualifiesForFreeDelivery).toBe(false);
    expect(quote.amountForFreeDelivery).toBe(1);
    expect(quote.deliveryFee).toBe(49);
    expect(quote.amountPayable).toBe(1047);
  });

  it('unlocks free delivery once the bag crosses ₹999', () => {
    const quote = calculateQuote([chaiSet2()], null, NOW);
    expect(quote.subtotal).toBe(1099);
    expect(quote.totalMrp).toBe(1499);
    expect(quote.productDiscount).toBe(400);
    expect(quote.qualifiesForFreeDelivery).toBe(true);
    expect(quote.amountForFreeDelivery).toBe(0);
    expect(quote.deliveryFee).toBe(0);
    expect(quote.amountPayable).toBe(1099);
  });

  it('applies variant price and MRP deltas', () => {
    const quote = calculateQuote([chaiSet4(2)], null, NOW);
    expect(quote.lines[0].unitPrice).toBe(1599);
    expect(quote.lines[0].unitMrp).toBe(2199);
    expect(quote.lines[0].linePrice).toBe(3198);
    expect(quote.lines[0].lineMrp).toBe(4398);
    expect(quote.lines[0].lineDiscount).toBe(1200);
    expect(quote.totalItems).toBe(2);
    expect(quote.lineCount).toBe(1);
    expect(quote.productDiscount).toBe(1200);
    expect(quote.subtotal).toBe(3198);
    expect(quote.deliveryFee).toBe(0);
  });

  it('computes delivery on the subtotal after coupon discount', () => {
    // ₹1,099 − 10% (₹110) = ₹989 → below ₹999, so delivery is charged again.
    const quote = calculateQuote([chaiSet2()], 'NIMBU10', NOW);
    expect(quote.appliedCoupon?.code).toBe('NIMBU10');
    expect(quote.couponDiscount).toBe(110);
    expect(quote.amountBeforeDelivery).toBe(989);
    expect(quote.qualifiesForFreeDelivery).toBe(false);
    expect(quote.amountForFreeDelivery).toBe(10);
    expect(quote.deliveryFee).toBe(49);
    expect(quote.amountPayable).toBe(1038);
    expect(quote.totalSavings).toBe(400 + 110);
  });

  it('keeps free delivery when the bag stays above ₹999 after the coupon', () => {
    const quote = calculateQuote([chaiSet2(), candle()], 'NIMBU10', NOW);
    // Subtotal 1748; 10% = 175 → capped at 150 → 1598, still above ₹999.
    expect(quote.subtotal).toBe(1748);
    expect(quote.couponDiscount).toBe(150);
    expect(quote.amountBeforeDelivery).toBe(1598);
    expect(quote.qualifiesForFreeDelivery).toBe(true);
    expect(quote.deliveryFee).toBe(0);
    expect(quote.amountPayable).toBe(1598);
    // 250 (candle) + 400 (cups) product discount + 150 coupon.
    expect(quote.totalSavings).toBe(800);
  });

  it('caps percentage coupons and flat coupons at the subtotal', () => {
    const nimbu = calculateQuote([chaiSet4(2)], 'nimbu10', NOW);
    expect(nimbu.appliedCoupon?.code).toBe('NIMBU10');
    expect(nimbu.couponDiscount).toBe(150); // 10% of 3198 = 320 → capped at 150
    expect(nimbu.amountPayable).toBe(3048);

    const bigsip = calculateQuote([chaiSet4(2)], 'BIGSIP', NOW);
    expect(bigsip.couponDiscount).toBe(300); // 15% = 480 → capped at 300
    expect(bigsip.amountPayable).toBe(2898);

    const home = calculateQuote([chaiSet4(2)], 'HOME20', NOW);
    expect(home.couponDiscount).toBe(500); // 20% = 640 → capped at 500
    expect(home.amountPayable).toBe(2698);
    expect(home.totalSavings).toBe(1200 + 500);
  });

  it('applies flat coupons when the minimum is met', () => {
    const quote = calculateQuote([chaiSet2()], 'TANGY200', NOW);
    expect(quote.couponDiscount).toBe(200);
    expect(quote.amountBeforeDelivery).toBe(899);
    expect(quote.deliveryFee).toBe(49);
    expect(quote.amountPayable).toBe(948);
    expect(quote.totalSavings).toBe(400 + 200);
  });

  it('ignores coupons that are not eligible yet or expired', () => {
    const belowMin = calculateQuote([candle()], 'TANGY200', NOW);
    expect(belowMin.appliedCoupon).toBeNull();
    expect(belowMin.couponDiscount).toBe(0);
    expect(belowMin.couponEvaluation?.status).toBe('min-order');
    expect(belowMin.couponEvaluation?.shortfall).toBe(350);
    expect(belowMin.amountPayable).toBe(698);

    const expired = calculateQuote([chaiSet2()], 'SORRY50', NOW);
    expect(expired.appliedCoupon).toBeNull();
    expect(expired.couponEvaluation?.status).toBe('expired');
    expect(expired.couponDiscount).toBe(0);
    expect(expired.amountPayable).toBe(1099);
  });

  it('ignores unknown coupon codes safely', () => {
    const quote = calculateQuote([candle()], 'DOESNOTEXIST', NOW);
    expect(quote.coupon).toBeNull();
    expect(quote.couponEvaluation).toBeNull();
    expect(quote.appliedCoupon).toBeNull();
    expect(quote.amountPayable).toBe(698);
  });
});

describe('calculateQuote — quantity and data safety', () => {
  it('clamps quantities between 1 and 10', () => {
    expect(calculateQuote([candle(99)], null, NOW).lines[0].quantity).toBe(10);
    expect(calculateQuote([candle(0)], null, NOW).lines[0].quantity).toBe(1);
    expect(calculateQuote([candle(-4)], null, NOW).lines[0].quantity).toBe(1);
    expect(calculateQuote([candle(2.9)], null, NOW).lines[0].quantity).toBe(2);
    expect(calculateQuote([candle(Number.NaN)], null, NOW).lines[0].quantity).toBe(1);
    expect(calculateQuote([candle(99)], null, NOW).totalItems).toBe(10);
  });

  it('drops lines with unknown products or variants', () => {
    const quote = calculateQuote(
      [
        candle(),
        { productId: 'ghost-product', variantId: 'x', quantity: 1 },
        { productId: 'dhoop-chhaon-candle', variantId: 'ghost-variant', quantity: 1 },
      ],
      null,
      NOW,
    );
    expect(quote.lineCount).toBe(1);
    expect(quote.subtotal).toBe(649);
  });
});

describe('calculateQuote — Cash on Delivery eligibility', () => {
  it('allows COD on a ₹4,996 order', () => {
    const quote = calculateQuote([chaiSet4(2), planter(2)], null, NOW);
    expect(quote.subtotal).toBe(4996);
    expect(quote.amountPayable).toBe(4996);
    expect(quote.codAvailable).toBe(true);
  });

  it('blocks COD once the payable amount reaches ₹5,000', () => {
    const quote = calculateQuote([chaiSet4(2), planter(2), stickyNotes()], null, NOW);
    expect(quote.subtotal).toBe(5195);
    expect(quote.amountPayable).toBe(5195);
    expect(quote.codAvailable).toBe(false);
  });

  it('uses the final payable amount, so a coupon can bring COD back under ₹5,000', () => {
    const quote = calculateQuote([chaiSet4(2), planter(2), stickyNotes()], 'HOME20', NOW);
    // Subtotal 5195 → 20% = 1039, capped at 500 → payable 4695.
    expect(quote.couponDiscount).toBe(500);
    expect(quote.amountPayable).toBe(4695);
    expect(quote.codAvailable).toBe(true);
  });
});
