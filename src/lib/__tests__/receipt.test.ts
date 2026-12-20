import { describe, expect, it } from 'vitest';
import { DEFAULT_ADDRESSES } from '../../data/addresses';
import type { Order } from '../../types';
import { buildReceiptText, buildShareText } from '../receipt';

const baseOrder: Order = {
  id: 'NIMBU-7K2M9Q',
  createdAt: new Date(2026, 11, 20, 10, 45, 0).toISOString(),
  items: [
    {
      productId: 'dhoop-chhaon-candle',
      name: 'Dhoop Chhaon Candle',
      brand: 'Nimbu Studio',
      image: '/images/products/dhoop-candle.webp',
      variantLabel: 'Wild Fig',
      variantId: 'wild-fig',
      quantity: 2,
      unitPrice: 649,
      unitMrp: 899,
      linePrice: 1298,
      lineMrp: 1798,
    },
    {
      productId: 'sardi-special-knit-throw',
      name: 'Sardi Special Knit Throw',
      brand: 'Ghar Goods',
      image: '/images/products/knit-throw.webp',
      variantLabel: 'Oat Cream',
      variantId: 'oat-cream',
      quantity: 1,
      unitPrice: 1499,
      unitMrp: 1999,
      linePrice: 1499,
      lineMrp: 1999,
    },
  ],
  totalItems: 3,
  totalMrp: 3797,
  productDiscount: 1000,
  couponCode: 'BIGSIP',
  couponDiscount: 300,
  deliveryFee: 0,
  amountPaid: 2497,
  paymentMethod: 'upi',
  paymentLabel: 'UPI · Google Pay',
  address: DEFAULT_ADDRESSES[0],
  deliverySlot: { date: '2026-12-22', slotId: 'afternoon', slotLabel: '12 PM – 4 PM' },
};

describe('buildReceiptText', () => {
  const receipt = buildReceiptText(baseOrder);

  it('carries the order identity, amount and payment details', () => {
    expect(receipt).toContain('NIMBU. — ORDER RECEIPT');
    expect(receipt).toContain('Order ID       : NIMBU-7K2M9Q');
    expect(receipt).toContain('Placed on      : 20 Dec 2026, 10:45 am');
    expect(receipt).toContain('Payment method : UPI · Google Pay');
    expect(receipt).toContain('Order status   : CONFIRMED (mock)');
    expect(receipt).toContain('AMOUNT PAID              ₹2,497');
  });

  it('lists every item with quantity, brand, variant and Indian-formatted line price', () => {
    expect(receipt).toContain('2 x Dhoop Chhaon Candle');
    expect(receipt).toContain('   Nimbu Studio | Wild Fig');
    expect(receipt).toContain('   ₹1,298');
    expect(receipt).toContain('1 x Sardi Special Knit Throw');
    expect(receipt).toContain('   Ghar Goods | Oat Cream');
    expect(receipt).toContain('   ₹1,499');
  });

  it('shows the full price breakdown in Indian format', () => {
    expect(receipt).toContain('Total MRP                ₹3,797');
    expect(receipt).toContain('Product discount        -₹1,000');
    expect(receipt).toContain('Coupon (BIGSIP)              -₹300');
    expect(receipt).toContain('Delivery fee             FREE');
  });

  it('includes the delivery address, phone and estimated delivery window', () => {
    expect(receipt).toContain('Aarav Sharma');
    expect(receipt).toContain('402, Sea Breeze Apartments, 14th Road');
    expect(receipt).toContain('Bandra West');
    expect(receipt).toContain('Mumbai, Maharashtra 400050');
    expect(receipt).toContain('+91 98765 43210');
    expect(receipt).toMatch(/Estimated delivery: .*22 Dec,? 2026 \| 12 PM – 4 PM/);
    expect(receipt).toContain('This is a demo receipt. No real payment was processed.');
  });

  it('handles orders without a coupon, without line2 and with a paid delivery fee', () => {
    const simple: Order = {
      ...baseOrder,
      couponCode: null,
      couponDiscount: 0,
      deliveryFee: 49,
      amountPaid: 698,
      address: { ...DEFAULT_ADDRESSES[0], line2: undefined },
      items: [baseOrder.items[0]],
    };
    const text = buildReceiptText(simple);
    expect(text).not.toContain('Bandra West');
    expect(text).toContain('Coupon              -₹0');
    expect(text).toContain('Delivery fee             ₹49');
    expect(text).toContain('AMOUNT PAID              ₹698');
    expect(text).not.toContain('null');
    expect(text).not.toContain('undefined');
  });
});

describe('buildShareText', () => {
  it('summarizes the order for sharing', () => {
    expect(buildShareText(baseOrder)).toBe(
      'My Nimbu order NIMBU-7K2M9Q is confirmed! ₹2,497 paid via UPI · Google Pay. 3 items on the way.',
    );
  });

  it('uses the singular for a single-item order', () => {
    const text = buildShareText({ ...baseOrder, totalItems: 1, amountPaid: 698 });
    expect(text).toContain('₹698 paid');
    expect(text).toContain('1 item on the way.');
  });
});
