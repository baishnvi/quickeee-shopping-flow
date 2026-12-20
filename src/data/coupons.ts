import type { Coupon } from '../types';

/**
 * Seven mock offers: four percentage (with caps) and three flat.
 * SORRY50 is intentionally expired so the unavailable state has a real example.
 */
export const COUPONS: Coupon[] = [
  {
    code: 'NIMBU10',
    type: 'percentage',
    value: 10,
    maxDiscount: 150,
    minOrder: 499,
    expiry: '2028-12-31',
    title: 'Little win',
    description: 'A flat 10% off your bag, capped at ₹150. Small joy, instantly applied.',
    theme: 'lime',
    terms: [
      'Valid on orders of ₹499 and above after product discounts.',
      'Maximum discount of ₹150.',
      'Cannot be combined with any other coupon.',
    ],
  },
  {
    code: 'TANGY200',
    type: 'flat',
    value: 200,
    minOrder: 999,
    expiry: '2028-03-31',
    title: 'Tangy ₹200 off',
    description: 'Flat ₹200 off when your bag crosses ₹999. Go on, treat yourself.',
    theme: 'tang',
    terms: [
      'Valid on orders of ₹999 and above after product discounts.',
      'Flat ₹200 discount, applied before delivery charges.',
      'Cannot be combined with any other coupon.',
    ],
  },
  {
    code: 'BIGSIP',
    type: 'percentage',
    value: 15,
    maxDiscount: 300,
    minOrder: 1499,
    expiry: '2028-06-30',
    title: 'Big bag energy',
    description: '15% off bags over ₹1,499, up to ₹300. The more you bag, the more you save.',
    theme: 'sky',
    terms: [
      'Valid on orders of ₹1,499 and above after product discounts.',
      '15% off with a maximum discount of ₹300.',
      'Cannot be combined with any other coupon.',
    ],
  },
  {
    code: 'HOME20',
    type: 'percentage',
    value: 20,
    maxDiscount: 500,
    minOrder: 2499,
    expiry: '2028-09-30',
    title: 'Home, sweet home',
    description: '20% off big bags over ₹2,499, up to ₹500. Time for that wishlist haul.',
    theme: 'butter',
    terms: [
      'Valid on orders of ₹2,499 and above after product discounts.',
      '20% off with a maximum discount of ₹500.',
      'Cannot be combined with any other coupon.',
    ],
  },
  {
    code: 'WEEKEND100',
    type: 'flat',
    value: 100,
    minOrder: 799,
    expiry: '2028-08-15',
    title: 'Weekend treat',
    description: 'Flat ₹100 off orders over ₹799. Because weekends deserve a little extra.',
    theme: 'rose',
    terms: [
      'Valid on orders of ₹799 and above after product discounts.',
      'Flat ₹100 discount, applied before delivery charges.',
      'Cannot be combined with any other coupon.',
    ],
  },
  {
    code: 'LOYALTY250',
    type: 'flat',
    value: 250,
    minOrder: 1999,
    expiry: '2028-11-30',
    title: 'Big cart, bigger thank you',
    description: 'Flat ₹250 off when your bag reaches ₹1,999. Our way of saying shukriya.',
    theme: 'mint',
    terms: [
      'Valid on orders of ₹1,999 and above after product discounts.',
      'Flat ₹250 discount, applied before delivery charges.',
      'Cannot be combined with any other coupon.',
    ],
  },
  {
    code: 'SORRY50',
    type: 'flat',
    value: 50,
    minOrder: 299,
    expiry: '2025-12-31',
    title: 'The one that got away',
    description: 'Flat ₹50 off orders over ₹299. This offer has retired — but new ones are waiting.',
    theme: 'stone',
    terms: [
      'This coupon expired on 31 December 2025.',
      'It can no longer be applied to new orders.',
    ],
  },
];

export const COUPON_MAP: Record<string, Coupon> = Object.fromEntries(
  COUPONS.map((coupon) => [coupon.code, coupon]),
);

export function findCoupon(code: string): Coupon | undefined {
  return COUPON_MAP[code.trim().toUpperCase()];
}
