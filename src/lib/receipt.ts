import type { Order } from '../types';
import { formatDateTime, formatINR, formatPhone } from './format';

/** Plain-text receipt that can be downloaded without any backend. */
export function buildReceiptText(order: Order): string {
  const placed = formatDateTime(order.createdAt);
  const deliveryDate = new Date(`${order.deliverySlot.date}T12:00:00`).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const rule = '----------------------------------------';

  const itemLines = order.items.flatMap((item) => [
    `${item.quantity} x ${item.name}`,
    `   ${item.brand} | ${item.variantLabel}`,
    `   ${formatINR(item.linePrice)}`,
  ]);

  const lines = [
    'NIMBU. — ORDER RECEIPT',
    'Tangy goods for everyday living.',
    '========================================',
    `Order ID       : ${order.id}`,
    `Placed on      : ${placed.date}, ${placed.time}`,
    `Payment method : ${order.paymentLabel}`,
    `Order status   : CONFIRMED (mock)`,
    '',
    'ITEMS',
    rule,
    ...itemLines,
    '',
    rule,
    `Total MRP                ${formatINR(order.totalMrp)}`,
    `Product discount        -${formatINR(order.productDiscount)}`,
    `Coupon${order.couponCode ? ` (${order.couponCode})` : ''}              -${formatINR(order.couponDiscount)}`,
    `Delivery fee             ${order.deliveryFee === 0 ? 'FREE' : formatINR(order.deliveryFee)}`,
    rule,
    `AMOUNT PAID              ${formatINR(order.amountPaid)}`,
    '',
    'DELIVERING TO',
    rule,
    order.address.fullName,
    order.address.line1,
    ...(order.address.line2 ? [order.address.line2] : []),
    `${order.address.city}, ${order.address.state} ${order.address.pincode}`,
    formatPhone(order.address.phone),
    '',
    `Estimated delivery: ${deliveryDate} | ${order.deliverySlot.slotLabel}`,
    '',
    'This is a demo receipt. No real payment was processed.',
    'nimbu.example (mock storefront)',
  ];

  return lines.join('\n');
}

export function buildShareText(order: Order): string {
  return [
    `My Nimbu order ${order.id} is confirmed!`,
    `${formatINR(order.amountPaid)} paid via ${order.paymentLabel}.`,
    `${order.totalItems} item${order.totalItems === 1 ? '' : 's'} on the way.`,
  ].join(' ');
}
