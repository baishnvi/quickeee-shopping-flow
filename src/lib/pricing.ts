import { findCoupon } from '../data/coupons';
import { getProduct, getVariant, variantMrp, variantPrice } from '../data/products';
import type { BagLine, Coupon, CouponEvaluation, PricedLine } from '../types';
import { evaluateCoupon } from './coupons';

export const FREE_DELIVERY_THRESHOLD = 999;
export const DELIVERY_FEE = 49;
export const COD_LIMIT = 5000;
export const MAX_QTY_PER_LINE = 10;

export interface Quote {
  lines: PricedLine[];
  lineCount: number;
  totalItems: number;
  totalMrp: number;
  productDiscount: number;
  /** Merchandise subtotal after product discounts, before coupon. */
  subtotal: number;
  coupon: Coupon | null;
  couponEvaluation: CouponEvaluation | null;
  /** Coupon that is actually applied (null when missing or not eligible). */
  appliedCoupon: Coupon | null;
  couponDiscount: number;
  amountBeforeDelivery: number;
  qualifiesForFreeDelivery: boolean;
  amountForFreeDelivery: number;
  deliveryFee: number;
  amountPayable: number;
  /** Product discount + coupon discount. */
  totalSavings: number;
  codAvailable: boolean;
}

export function isCodEligible(amountPayable: number): boolean {
  return Number.isFinite(amountPayable) && amountPayable >= 0 && amountPayable < COD_LIMIT;
}

/**
 * Turns raw bag lines into trustworthy totals. Unknown products or variants
 * are ignored safely, so corrupt localStorage can never crash the app.
 */
export function calculateQuote(
  items: BagLine[],
  couponCode: string | null | undefined,
  now: Date = new Date(),
): Quote {
  const lines: PricedLine[] = [];

  for (const item of items) {
    const product = getProduct(item.productId);
    if (!product) continue;
    const variant = getVariant(product, item.variantId);
    if (!variant) continue;
    const quantity = Math.min(
      MAX_QTY_PER_LINE,
      Math.max(1, Math.floor(Number(item.quantity) || 1)),
    );
    const unitPrice = variantPrice(product, variant);
    const unitMrp = variantMrp(product, variant);
    lines.push({
      product,
      variant,
      quantity,
      unitPrice,
      unitMrp,
      linePrice: unitPrice * quantity,
      lineMrp: unitMrp * quantity,
      lineDiscount: (unitMrp - unitPrice) * quantity,
    });
  }

  const totalItems = lines.reduce((sum, line) => sum + line.quantity, 0);
  const totalMrp = lines.reduce((sum, line) => sum + line.lineMrp, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.linePrice, 0);
  const productDiscount = totalMrp - subtotal;

  const coupon = couponCode ? (findCoupon(couponCode) ?? null) : null;
  const couponEvaluation = coupon ? evaluateCoupon(coupon, subtotal, now) : null;
  const hasItems = lines.length > 0;
  const appliedCoupon = hasItems && couponEvaluation?.eligible ? coupon : null;
  const couponDiscount = appliedCoupon ? Math.min(couponEvaluation!.discount, subtotal) : 0;

  const amountBeforeDelivery = Math.max(0, subtotal - couponDiscount);
  const qualifiesForFreeDelivery = hasItems && amountBeforeDelivery >= FREE_DELIVERY_THRESHOLD;
  const amountForFreeDelivery =
    !hasItems || qualifiesForFreeDelivery ? 0 : FREE_DELIVERY_THRESHOLD - amountBeforeDelivery;
  const deliveryFee = !hasItems ? 0 : qualifiesForFreeDelivery ? 0 : DELIVERY_FEE;
  const amountPayable = amountBeforeDelivery + deliveryFee;
  const totalSavings = productDiscount + couponDiscount;

  return {
    lines,
    lineCount: lines.length,
    totalItems,
    totalMrp,
    productDiscount,
    subtotal,
    coupon,
    couponEvaluation,
    appliedCoupon,
    couponDiscount,
    amountBeforeDelivery,
    qualifiesForFreeDelivery,
    amountForFreeDelivery,
    deliveryFee,
    amountPayable,
    totalSavings,
    codAvailable: hasItems && isCodEligible(amountPayable),
  };
}
