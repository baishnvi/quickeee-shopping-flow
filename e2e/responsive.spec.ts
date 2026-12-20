import { expect, test } from '@playwright/test';
import {
  expectNoHorizontalOverflow,
  line,
  sampleOrder,
  seedStore,
  waitForFonts,
  watchForErrors,
} from './helpers';

const VIEWPORTS = [
  { width: 360, height: 740 }, // small Android phone
  { width: 390, height: 844 }, // modern phone
  { width: 768, height: 1024 }, // tablet portrait
  { width: 1024, height: 768 }, // tablet landscape / small laptop
  { width: 1280, height: 800 }, // laptop
  { width: 1440, height: 900 }, // large desktop
];

test.describe('Responsive layout · 360px to 1440px', () => {
  test('every screen fits its viewport with no horizontal scrolling across six widths', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'desktop-chromium',
      'The viewport matrix sets its own sizes, so it runs once in the desktop project.',
    );
    test.setTimeout(240_000);
    const errors = watchForErrors(page);

    // A two-item bag with an applied coupon so every total row is populated.
    await seedStore(page, { items: [line.candle(2), line.chaiSet2()], couponCode: 'TANGY200' });

    for (const viewport of VIEWPORTS) {
      const label = `${viewport.width}×${viewport.height}`;
      await page.setViewportSize(viewport);

      // 1 ── Listing + variant picker
      await page.goto('/');
      await expect(page.getByText('Showing 16 of 16 finds')).toBeVisible();
      await waitForFonts(page);
      await expectNoHorizontalOverflow(page, `listing @ ${label}`);

      await page.locator('.product-add').first().click();
      const picker = page.getByRole('dialog');
      await expect(picker).toBeVisible();
      await waitForFonts(page);
      await expectNoHorizontalOverflow(page, `variant picker @ ${label}`);
      await page.getByRole('button', { name: 'Close variant picker' }).click();
      await expect(picker).toBeHidden();

      // 2 ── Bag
      await page.goto('/bag');
      await expect(
        page.getByRole('heading', { level: 1, name: 'Almost yours.' }),
      ).toBeVisible();
      await waitForFonts(page);
      await expectNoHorizontalOverflow(page, `bag @ ${label}`);

      // 3 ── Coupons
      await page.goto('/coupons');
      await expect(
        page.getByRole('heading', { level: 1, name: 'A little less on your bag.' }),
      ).toBeVisible();
      await waitForFonts(page);
      await expectNoHorizontalOverflow(page, `coupons @ ${label}`);

      // 4 ── Checkout & payment (mobile pay bar vs. desktop side panel)
      await page.goto('/checkout');
      await expect(
        page.getByRole('heading', { level: 1, name: 'Almost at your doorstep.' }),
      ).toBeVisible();
      await waitForFonts(page);
      await expectNoHorizontalOverflow(page, `checkout @ ${label}`);

      // 5 ── Payment success (seed a stored order, then boot the app on /success)
      await page.evaluate((order) => {
        const key = 'nimbu.store.v1';
        const current = JSON.parse(window.localStorage.getItem(key) ?? '{}');
        current.lastOrder = order;
        window.localStorage.setItem(key, JSON.stringify(current));
      }, sampleOrder);
      await page.goto('/success');
      await expect(page.getByTestId('order-id')).toBeVisible();
      await waitForFonts(page);
      await expectNoHorizontalOverflow(page, `success @ ${label}`);
    }

    expect(errors).toEqual([]);
  });
});
