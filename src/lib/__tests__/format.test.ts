import { describe, expect, it } from 'vitest';
import {
  discountPercent,
  formatDate,
  formatDateTime,
  formatINR,
  formatPhone,
  parseISODate,
  toISODate,
} from '../format';

describe('formatINR — Indian money format everywhere', () => {
  it.each([
    [0, '₹0'],
    [49, '₹49'],
    [999, '₹999'],
    [1299, '₹1,299'],
    [5499, '₹5,499'],
    [12499, '₹12,499'],
    [99999, '₹99,999'],
    [100000, '₹1,00,000'],
    [1234567, '₹12,34,567'],
  ])('formats %i as %s', (amount, expected) => {
    expect(formatINR(amount)).toBe(expected);
  });

  it('rounds to whole rupees and never emits a non-breaking space', () => {
    expect(formatINR(1299.4)).toBe('₹1,299');
    expect(formatINR(1299.6)).toBe('₹1,300');
    expect(formatINR(1299)).not.toContain('\u00a0');
  });

  it('falls back to ₹0 for non-finite input', () => {
    expect(formatINR(Number.NaN)).toBe('₹0');
    expect(formatINR(Number.POSITIVE_INFINITY)).toBe('₹0');
  });
});

describe('discountPercent', () => {
  it('rounds the whole-percent discount', () => {
    expect(discountPercent(649, 899)).toBe(28);
    expect(discountPercent(899, 1299)).toBe(31);
    expect(discountPercent(1199, 1699)).toBe(29);
  });

  it('returns 0 when there is no real discount', () => {
    expect(discountPercent(899, 899)).toBe(0);
    expect(discountPercent(999, 899)).toBe(0);
    expect(discountPercent(500, 0)).toBe(0);
    expect(discountPercent(Number.NaN, 100)).toBe(0);
  });
});

describe('date helpers', () => {
  it('parses ISO dates as local calendar dates', () => {
    const date = parseISODate('2028-12-31');
    expect(date.getFullYear()).toBe(2028);
    expect(date.getMonth()).toBe(11);
    expect(date.getDate()).toBe(31);
    expect(toISODate(date)).toBe('2028-12-31');
  });

  it('formats dates for receipts and coupon expiry', () => {
    expect(formatDate('2028-12-31')).toBe('31 Dec 2028');
    expect(formatDate('2025-12-31')).toBe('31 Dec 2025');
  });

  it('formats timestamps into a date and a time', () => {
    const placed = new Date(2026, 11, 20, 14, 5, 0);
    const formatted = formatDateTime(placed.toISOString());
    expect(formatted.date).toBe('20 Dec 2026');
    expect(formatted.time.replace(/\u00a0/g, ' ')).toMatch(/^2:05 ?pm$/i);
  });

  it('returns placeholders for an invalid timestamp', () => {
    expect(formatDateTime('not-a-date')).toEqual({ date: '—', time: '—' });
  });
});

describe('formatPhone', () => {
  it('formats a 10-digit Indian mobile number', () => {
    expect(formatPhone('9876543210')).toBe('+91 98765 43210');
    expect(formatPhone('+91 98765-43210')).toBe('+91 98765 43210');
  });

  it('leaves incomplete numbers untouched', () => {
    expect(formatPhone('12345')).toBe('12345');
  });
});
