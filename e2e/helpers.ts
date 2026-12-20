import fs from 'node:fs';
import path from 'node:path';
import { expect, type Locator, type Page } from '@playwright/test';

export const STORAGE_KEY = 'nimbu.store.v1';

export interface SeedLine {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface SeedState {
  items?: SeedLine[];
  couponCode?: string | null;
  wishlist?: string[];
  lastPayment?: { method: string; upiApp?: string; bankId?: string } | null;
  lastOrder?: unknown;
}

/** Product lines that mirror the real catalogue (prices are asserted in the specs). */
export const line = {
  candle: (quantity = 1): SeedLine => ({
    productId: 'dhoop-chhaon-candle',
    variantId: 'wild-fig',
    quantity,
  }),
  chaiSet2: (quantity = 1): SeedLine => ({
    productId: 'chai-chaupal-cup-set',
    variantId: 'set-of-2',
    quantity,
  }),
  chaiSet4: (quantity = 1): SeedLine => ({
    productId: 'chai-chaupal-cup-set',
    variantId: 'set-of-4',
    quantity,
  }),
  planter: (quantity = 1): SeedLine => ({
    productId: 'tota-ceramic-planter',
    variantId: 'cream',
    quantity,
  }),
  stickyNotes: (quantity = 1): SeedLine => ({
    productId: 'eureka-sticky-notes',
    variantId: 'lime-pop',
    quantity,
  }),
};

/**
 * Put a pre-built bag into localStorage before the app boots without ever
 * clobbering what the shopper does afterwards: a sessionStorage marker makes
 * the seed run exactly once per tab, so reloads inside a test stay realistic.
 * Call this before the first `page.goto(...)`.
 */
export async function seedStore(page: Page, seed: SeedState): Promise<void> {
  await page.addInitScript(
    ([key, value]) => {
      try {
        if (!window.sessionStorage.getItem('nimbu.e2e.seeded')) {
          window.localStorage.setItem(key, value);
          window.sessionStorage.setItem('nimbu.e2e.seeded', '1');
        }
      } catch {
        /* Storage can be blocked in some privacy modes — the app falls back to memory. */
      }
    },
    [STORAGE_KEY, JSON.stringify(seed)] as const,
  );
}

/** A complete mock order used to render the success screen directly. */
export const sampleOrder = {
  id: 'NIMBU-TEST01',
  createdAt: '2026-12-20T10:45:00.000+05:30',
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
  address: {
    id: 'addr-home',
    label: 'Home',
    fullName: 'Aarav Sharma',
    phone: '9876543210',
    line1: '402, Sea Breeze Apartments, 14th Road',
    line2: 'Bandra West',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400050',
  },
  deliverySlot: { date: '2026-12-22', slotId: 'afternoon', slotLabel: '12 PM – 4 PM' },
};

/** Collect console errors and uncaught exceptions so each flow can assert a clean run. */
export function watchForErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

/** The pay button the shopper can actually see (desktop inline CTA or mobile sticky bar). */
export function payButton(page: Page): Locator {
  return page.locator(
    '[data-testid="pay-button"]:visible, [data-testid="pay-button-desktop"]:visible',
  );
}

/** One row of a price breakdown, located by its exact label. */
export function breakdownRow(scope: Locator, label: string): Locator {
  return scope
    .locator('.price-breakdown > div')
    .filter({ has: scope.page().locator(`dt:text-is("${label}")`) })
    .locator('dd');
}

/** A coupon ticket on the coupons page, located by its code. */
export function couponCard(page: Page, code: string): Locator {
  return page
    .locator('.coupon-card')
    .filter({ has: page.locator(`.coupon-code:text-is("${code}")`) });
}

/** Fail with a readable list of elements if a page scrolls sideways. */
export async function expectNoHorizontalOverflow(page: Page, label: string): Promise<void> {
  const metrics = await page.evaluate(() => {
    const width = window.innerWidth;
    const offenders: string[] = [];
    if (document.documentElement.scrollWidth > width + 1) {
      for (const element of Array.from(document.querySelectorAll<HTMLElement>('body *'))) {
        const rect = element.getBoundingClientRect();
        if (rect.width < 1 || rect.height < 1 || rect.right <= width + 1) continue;
        let clipped = false;
        for (let parent = element.parentElement; parent; parent = parent.parentElement) {
          const style = getComputedStyle(parent);
          if (style.overflowX === 'hidden' || style.overflowX === 'clip' || style.overflow === 'hidden') {
            clipped = true;
            break;
          }
        }
        if (clipped) continue;
        const classes = String(element.className).split(/\s+/).slice(0, 2).join('.');
        offenders.push(`${element.tagName.toLowerCase()}.${classes} → right ${Math.round(rect.right)}px`);
        if (offenders.length >= 8) break;
      }
    }
    return {
      scrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      innerWidth: width,
      offenders,
    };
  });

  expect(
    metrics.scrollWidth,
    `${label} overflows horizontally at ${metrics.innerWidth}px (document ${metrics.scrollWidth}px, body ${metrics.bodyScrollWidth}px)${
      metrics.offenders.length ? `\nOffenders:\n  ${metrics.offenders.join('\n  ')}` : ''
    }`,
  ).toBeLessThanOrEqual(metrics.innerWidth + 1);
}

/** Wait for webfonts so screenshots never catch a fallback font flash. */
export async function waitForFonts(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

/** Directory for the five-screen documentation screenshots of a project. */
export function screenshotsDir(projectName: string): string {
  const folder = projectName.startsWith('mobile') ? 'mobile' : 'desktop';
  const dir = path.resolve('docs/screenshots', folder);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}
