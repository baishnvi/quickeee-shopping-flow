import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DELIVERY_SLOT,
  DELIVERY_TIME_SLOTS,
  formatDeliveryDate,
  getDeliveryDateOptions,
  slotLabelFor,
} from '../delivery';

describe('delivery slots', () => {
  it('offers morning, afternoon and evening windows, defaulting to afternoon', () => {
    expect(DELIVERY_TIME_SLOTS).toEqual([
      { id: 'morning', hint: 'Morning', label: '9 AM – 12 PM' },
      { id: 'afternoon', hint: 'Afternoon', label: '12 PM – 4 PM' },
      { id: 'evening', hint: 'Evening', label: '4 PM – 8 PM' },
    ]);
    expect(DEFAULT_DELIVERY_SLOT).toBe('afternoon');
  });

  it('resolves slot labels with a safe fallback', () => {
    expect(slotLabelFor('morning')).toBe('9 AM – 12 PM');
    expect(slotLabelFor('afternoon')).toBe('12 PM – 4 PM');
    expect(slotLabelFor('evening')).toBe('4 PM – 8 PM');
    expect(slotLabelFor('midnight' as never)).toBe('9 AM – 12 PM');
  });
});

describe('getDeliveryDateOptions', () => {
  it('starts tomorrow and returns the next three calendar days', () => {
    const options = getDeliveryDateOptions(new Date(2026, 11, 20, 18, 30), 3);
    expect(options).toEqual([
      { date: '2026-12-21', dayLabel: 'Tomorrow', dateLabel: '21 Dec' },
      { date: '2026-12-22', dayLabel: 'Tue', dateLabel: '22 Dec' },
      { date: '2026-12-23', dayLabel: 'Wed', dateLabel: '23 Dec' },
    ]);
  });

  it('rolls over months and years correctly', () => {
    const options = getDeliveryDateOptions(new Date(2026, 11, 31, 23, 59), 2);
    expect(options).toEqual([
      { date: '2027-01-01', dayLabel: 'Tomorrow', dateLabel: '1 Jan' },
      { date: '2027-01-02', dayLabel: 'Sat', dateLabel: '2 Jan' },
    ]);
  });

  it('defaults to three options and supports custom counts', () => {
    expect(getDeliveryDateOptions(new Date(2026, 0, 10))).toHaveLength(3);
    expect(getDeliveryDateOptions(new Date(2026, 0, 10), 1)).toHaveLength(1);
    expect(getDeliveryDateOptions(new Date(2026, 0, 10), 0)).toEqual([]);
  });
});

describe('formatDeliveryDate', () => {
  it('formats an ISO date as a friendly full date', () => {
    expect(formatDeliveryDate('2026-12-22')).toBe('Tuesday, 22 Dec 2026');
    expect(formatDeliveryDate('2027-01-01')).toBe('Friday, 1 Jan 2027');
  });
});
