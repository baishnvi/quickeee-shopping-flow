import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { STORAGE_KEY } from '../state/store';
import type { BagLine, LastPayment } from '../types';

export interface SeedState {
  items?: BagLine[];
  couponCode?: string | null;
  wishlist?: string[];
  lastPayment?: LastPayment | null;
  lastOrder?: unknown;
  addresses?: unknown[];
  selectedAddressId?: string;
}

/** Seed the persisted store before mounting the app (simulates a returning shopper). */
export function seedStore(seed: SeedState): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
}

/** Read whatever the app has persisted. */
export function readStore(): Record<string, unknown> {
  return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, unknown>;
}

/** Mount the full app (providers + router + layout) at a given route. */
export function renderApp(route = '/') {
  window.history.pushState({}, '', route);
  const user = userEvent.setup();
  return { user, ...render(<App />) };
}

/** Collapse whitespace so split text nodes are easy to assert on. */
export function textOf(element: Element | null | undefined): string {
  return (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

/** Read a price-breakdown row's value (e.g. "Amount payable" → "₹698"). */
export function breakdown(root: ParentNode, label: string): string {
  const rows = Array.from(root.querySelectorAll('.price-breakdown > div'));
  const row = rows.find((entry) => textOf(entry.querySelector('dt')) === label);
  return textOf(row?.querySelector('dd'));
}

/** The text currently shown in the global toast region. */
export function toastText(): string {
  return textOf(document.querySelector('.toast-region .toast'));
}

export const candle = (quantity = 1): BagLine => ({
  productId: 'dhoop-chhaon-candle',
  variantId: 'wild-fig',
  quantity,
});

export const chaiSet2 = (quantity = 1): BagLine => ({
  productId: 'chai-chaupal-cup-set',
  variantId: 'set-of-2',
  quantity,
});

export const chaiSet4 = (quantity = 1): BagLine => ({
  productId: 'chai-chaupal-cup-set',
  variantId: 'set-of-4',
  quantity,
});

export const planter = (quantity = 1): BagLine => ({
  productId: 'tota-ceramic-planter',
  variantId: 'cream',
  quantity,
});

export const stickyNotes = (quantity = 1): BagLine => ({
  productId: 'eureka-sticky-notes',
  variantId: 'lime-pop',
  quantity,
});
