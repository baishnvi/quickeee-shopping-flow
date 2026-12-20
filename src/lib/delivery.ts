import type { SlotId } from '../types';
import { toISODate } from './format';

export interface DeliveryDateOption {
  date: string;
  dayLabel: string;
  dateLabel: string;
}

export interface DeliveryTimeSlot {
  id: SlotId;
  hint: string;
  label: string;
}

export const DELIVERY_TIME_SLOTS: DeliveryTimeSlot[] = [
  { id: 'morning', hint: 'Morning', label: '9 AM – 12 PM' },
  { id: 'afternoon', hint: 'Afternoon', label: '12 PM – 4 PM' },
  { id: 'evening', hint: 'Evening', label: '4 PM – 8 PM' },
];

export const DEFAULT_DELIVERY_SLOT: SlotId = 'afternoon';

/** Next few calendar days, starting tomorrow, formatted for Indian shoppers. */
export function getDeliveryDateOptions(now: Date = new Date(), count = 3): DeliveryDateOption[] {
  const options: DeliveryDateOption[] = [];
  for (let index = 0; index < count; index += 1) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + index + 1);
    const dayLabel =
      index === 0
        ? 'Tomorrow'
        : date.toLocaleDateString('en-IN', { weekday: 'short' });
    const dateLabel = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    options.push({ date: toISODate(date), dayLabel, dateLabel });
  }
  return options;
}

export function slotLabelFor(slotId: SlotId): string {
  return DELIVERY_TIME_SLOTS.find((slot) => slot.id === slotId)?.label ?? DELIVERY_TIME_SLOTS[0].label;
}

/** "Tuesday, 22 Dec 2026" for a YYYY-MM-DD date string. */
export function formatDeliveryDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(year, (month || 1) - 1, day || 1);
  return date.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
