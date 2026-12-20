import path from 'node:path';
import { expect, test } from '@playwright/test';
import {
  line,
  payButton,
  screenshotsDir,
  seedStore,
  waitForFonts,
  watchForErrors,
} from './helpers';

/**
 * Produces the submission screenshots in docs/screenshots/{desktop,mobile}/:
 * 01-listing, 02-bag, 03-coupons, 04-checkout, 05-success.
 * The flow is driven for real (variant → bag → best coupon → Google Pay → success)
 * so every frame shows genuine, consistent numbers.
 */
test.describe('Documentation screenshots', () => {
  test('captures the five shopping screens for this form factor', async ({ page }, testInfo) => {
    test.setTimeout(120_000);
    const errors = watchForErrors(page);
    const dir = screenshotsDir(testInfo.project.name);
    const isMobile = testInfo.project.name.startsWith('mobile');
    const settle = (ms = 450) => page.waitForTimeout(ms);

    // 1 ── Listing ──────────────────────────────────────────────────────────
    await page.goto('/');
    await expect(page.getByText('Showing 16 of 16 finds')).toBeVisible();
    await waitForFonts(page);
    await settle(800); // entrance animations

    // Frame the catalogue toolbar with the first row of products and their prices.
    await page.evaluate((mobile) => {
      const grid = document.querySelector('.product-grid');
      if (!grid) return;
      const top = grid.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, Math.max(0, top - (mobile ? 100 : 150)));
    }, isMobile);
    await settle(700); // scrolled-in cards + images
    await page.screenshot({ path: path.join(dir, '01-listing.png') });

    // Seed a realistic two-item bag: candle ₹649 + cup set ₹1,099 = ₹1,748 (free delivery).
    await seedStore(page, { items: [line.candle(), line.chaiSet2()] });

    // 2 ── Bag ──────────────────────────────────────────────────────────────
    await page.goto('/bag');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Almost yours.' }),
    ).toBeVisible();
    await waitForFonts(page);
    await settle(700);
    await page.screenshot({ path: path.join(dir, '02-bag.png') });

    // 3 ── Coupons ──────────────────────────────────────────────────────────
    await page.goto('/coupons');
    await expect(
      page.getByRole('heading', { level: 1, name: 'A little less on your bag.' }),
    ).toBeVisible();
    await waitForFonts(page);
    await settle(700);
    await page.screenshot({ path: path.join(dir, '03-coupons.png') });

    // Apply the highlighted best offer so the checkout shows a live coupon discount:
    // ₹1,748 − ₹262 (BIGSIP, 15% capped at ₹300) = ₹1,486 payable, with free delivery.
    await page.locator('.coupon-card.is-available .coupon-apply').first().click();
    await expect(page).toHaveURL(/\/bag$/);
    await expect(page.locator('.applied-coupon')).toContainText('BIGSIP applied');

    // 4 ── Checkout & payment ───────────────────────────────────────────────
    await page.goto('/checkout');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Almost at your doorstep.' }),
    ).toBeVisible();
    await page.locator('.upi-app', { hasText: 'Google Pay' }).click();
    await waitForFonts(page);
    await settle(700);
    await page.screenshot({ path: path.join(dir, '04-checkout.png') });

    // 5 ── Payment success ──────────────────────────────────────────────────
    const pay = payButton(page);
    await expect(pay).toContainText('Pay ₹1,486');
    await expect(pay).toBeEnabled();
    await pay.click();

    await expect(page).toHaveURL(/\/success$/, { timeout: 15_000 });
    await expect(
      page.getByRole('heading', { level: 1, name: "It's on its way, Aarav!" }),
    ).toBeVisible();
    await waitForFonts(page);
    await settle(1400); // let the confetti bloom before freezing the frame
    await page.screenshot({ path: path.join(dir, '05-success.png') });

    expect(errors).toEqual([]);
  });
});
