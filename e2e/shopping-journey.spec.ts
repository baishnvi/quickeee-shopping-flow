import { expect, test } from '@playwright/test';
import { breakdownRow, payButton, watchForErrors } from './helpers';

/**
 * The complete five-screen journey, driven only through the UI:
 * listing → variant picker → bag → coupons → checkout (UPI) → success.
 * Runs on both the desktop and mobile projects.
 */
test.describe('Full shopping journey', () => {
  test('listing → variant → bag → coupon → checkout → success, surviving reloads', async ({
    page,
  }) => {
    const errors = watchForErrors(page);

    // ---------------------------------------------------------------- Listing
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    // The catalogue shows a short skeleton before the real cards. Under load it may
    // resolve quickly, so accept either the loading state or the already-loaded grid.
    const skeletonGrid = page.locator('.product-grid[aria-busy="true"]');
    const loadedCount = page.getByText('Showing 16 of 16 finds');
    await expect(skeletonGrid.or(loadedCount)).toBeVisible();
    await expect(loadedCount).toBeVisible();
    const cards = page.locator('.product-card');
    await expect(cards).toHaveCount(16);

    // Search, clear, sort by discount, then back to featured.
    const search = page.getByLabel('Search products');
    await search.fill('candle');
    await expect(page.getByText('Showing 1 of 16 finds')).toBeVisible();
    await expect(cards).toHaveCount(1);
    await page.getByRole('button', { name: 'Clear search' }).click();
    await expect(cards).toHaveCount(16);

    const sort = page.getByLabel('Sort products');
    await sort.selectOption('price-asc');
    await expect(cards.first().getByRole('heading')).toHaveText('Eureka Sticky Notes');
    await expect(cards.first().locator('.price-now')).toHaveText('₹199');
    await sort.selectOption('price-desc');
    await expect(cards.last().getByRole('heading')).toHaveText('Eureka Sticky Notes');
    await expect(cards.first().locator('.price-now')).toHaveText('₹1,499');
    await sort.selectOption('discount');
    await expect(cards.first().getByRole('heading')).toHaveText('Tota Ceramic Planter');
    await expect(cards.first().locator('.price-off')).toHaveText('31% off');
    await sort.selectOption('featured');

    // A filter combo with no matches shows the empty state; recover in one click.
    await page.getByRole('button', { name: /^Desk/ }).click();
    await expect(page.getByText('Showing 4 of 16 finds')).toBeVisible();
    await page.getByLabel('Filter by price').selectOption('1200-plus');
    await expect(page.getByText('Showing 0 of 16 finds')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'No matches in this basket.' })).toBeVisible();
    await page.locator('.catalogue-empty').getByRole('button', { name: /Clear filters/ }).click();
    await expect(page.getByText('Showing 16 of 16 finds')).toBeVisible();
    await expect(cards).toHaveCount(16);

    // ------------------------------------------ Variant picker → add to bag
    const addCups = page.getByRole('button', { name: /^Add Chai Chaupal Cup Set to bag/ });
    await addCups.scrollIntoViewIfNeeded();
    await addCups.click();

    const picker = page.getByRole('dialog', { name: 'Chai Chaupal Cup Set' });
    await expect(picker).toBeVisible();
    await expect(picker.getByRole('radio', { name: /Set of 4/ })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    await picker.getByRole('radio', { name: /Set of 4/ }).click();
    await expect(picker.locator('.picker-price strong')).toHaveText('₹1,599');
    await expect(picker.locator('.picker-add')).toContainText('Add to bag · ₹1,599');
    await picker.locator('.picker-add').click();

    await expect(picker).toBeHidden();
    await expect(page.locator('.toast')).toContainText(
      'Added 1 × Chai Chaupal Cup Set (Set of 4) to your bag.',
    );
    const bagLink = page.getByRole('link', { name: /Open bag, 1 item/ });
    await expect(bagLink).toBeVisible();

    // -------------------------------------------------------------------- Bag
    await bagLink.click();
    await expect(page).toHaveURL(/\/bag$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Almost yours.' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Chai Chaupal Cup Set' })).toBeVisible();

    const aside = page.getByRole('complementary', { name: 'Order summary' });
    const variant = page.locator('#bag-variant-chai-chaupal-cup-set');
    await expect(variant).toHaveValue('set-of-4');
    await expect(breakdownRow(aside, 'Amount payable')).toHaveText('₹1,599');
    await expect(breakdownRow(aside, 'Total MRP')).toHaveText('₹2,199');
    await expect(breakdownRow(aside, 'Product discount')).toHaveText('− ₹600');

    // Change the variant right inside the bag: ₹1,599 → ₹1,099.
    await variant.selectOption('set-of-2');
    await expect(page.locator('#bag-variant-chai-chaupal-cup-set')).toHaveValue('set-of-2');
    await expect(breakdownRow(aside, 'Amount payable')).toHaveText('₹1,099');
    await expect(breakdownRow(aside, 'Total MRP')).toHaveText('₹1,499');
    await expect(breakdownRow(aside, 'Delivery fee')).toContainText('FREE');
    await expect(aside.locator('.delivery-meter')).toContainText('Free delivery unlocked!');

    // ---------------------------------------------------------------- Coupons
    await aside.getByRole('link', { name: /Find your best deal/ }).click();
    await expect(page).toHaveURL(/\/coupons$/);
    await expect(page.locator('.coupon-card.is-available')).toHaveCount(3);
    await expect(page.locator('.coupon-card.is-unavailable')).toHaveCount(4);

    // Best offer on a ₹1,099 bag: TANGY200 (flat ₹200) is sorted first.
    const bestCard = page.locator('.coupon-card.is-available').first();
    await expect(bestCard.locator('.coupon-code')).toHaveText('TANGY200');
    await expect(bestCard.locator('.best-badge')).toBeVisible();
    await bestCard.locator('.coupon-apply').click();

    // Applying returns to the bag with updated totals and a confirmation toast.
    await expect(page).toHaveURL(/\/bag$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Almost yours.' }),
    ).toBeVisible();
    await expect(page.locator('.toast')).toContainText(
      'Coupon TANGY200 applied — you saved ₹200!',
    );

    const asideAfterCoupon = page.getByRole('complementary', { name: 'Order summary' });
    await expect(asideAfterCoupon.locator('.applied-coupon')).toContainText('TANGY200 applied');
    await expect(breakdownRow(asideAfterCoupon, 'Coupon discount (TANGY200)')).toHaveText(
      '− ₹200',
    );
    // ₹1,099 − ₹200 = ₹899 → under ₹999, so ₹49 delivery applies: ₹948 payable.
    await expect(breakdownRow(asideAfterCoupon, 'Delivery fee')).toHaveText('₹49');
    await expect(breakdownRow(asideAfterCoupon, 'Amount payable')).toHaveText('₹948');
    await expect(asideAfterCoupon.locator('.delivery-meter')).toContainText(
      'Add ₹100 more for free delivery',
    );

    // Bag, coupon and totals survive a hard refresh.
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'Almost yours.' })).toBeVisible();
    const asideAfterReload = page.getByRole('complementary', { name: 'Order summary' });
    await expect(asideAfterReload.locator('.applied-coupon')).toContainText('TANGY200 applied');
    await expect(breakdownRow(asideAfterReload, 'Amount payable')).toHaveText('₹948');
    await expect(page.getByRole('link', { name: /Open bag, 1 item/ })).toBeVisible();

    // Add a second set: coupon still applies, free delivery unlocks, total updates live.
    await page
      .getByRole('button', { name: 'Increase quantity of Chai Chaupal Cup Set' })
      .click();
    await expect(page.getByRole('link', { name: /Open bag, 2 items/ })).toBeVisible();
    await expect(breakdownRow(asideAfterReload, 'Amount payable')).toHaveText('₹1,998');
    await expect(breakdownRow(asideAfterReload, 'Delivery fee')).toContainText('FREE');
    await expect(breakdownRow(asideAfterReload, 'Coupon discount (TANGY200)')).toHaveText(
      '− ₹200',
    );

    // --------------------------------------------------------------- Checkout
    await asideAfterReload.getByRole('link', { name: /Proceed to checkout/ }).click();
    await expect(page).toHaveURL(/\/checkout/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Almost at your doorstep.' }),
    ).toBeVisible();

    // Saved address and delivery slot are pre-filled.
    await expect(page.locator('.address-card')).toContainText('Aarav Sharma');
    await expect(page.locator('.address-card')).toContainText('Bandra West');
    await expect(page.locator('.slot-summary')).toContainText('Arriving');

    // The exact final amount is always on the pay button, which is locked until payment is valid.
    const pay = payButton(page);
    await expect(pay).toContainText('Pay ₹1,998');
    await expect(pay).toBeDisabled();

    if (await page.locator('.checkout-aside').isVisible()) {
      // Desktop: the summary lives in a sticky side panel.
      const desktopSummary = page.getByRole('complementary', { name: 'Order summary' });
      await expect(breakdownRow(desktopSummary, 'Amount payable')).toHaveText('₹1,998');
      await expect(breakdownRow(desktopSummary, 'Coupon discount (TANGY200)')).toHaveText(
        '− ₹200',
      );
    } else {
      // Mobile: the breakdown opens as a sheet above the sticky pay bar.
      await page.locator('.mobile-paybar__total').click();
      const sheet = page.locator('#mobile-summary');
      await expect(sheet).toBeVisible();
      await expect(breakdownRow(sheet, 'Amount payable')).toHaveText('₹1,998');
      await expect(breakdownRow(sheet, 'Coupon (TANGY200)')).toHaveText('− ₹200');
      await page.locator('.mobile-paybar__total').click();
      await expect(sheet).toBeHidden();
    }

    // Pick Google Pay from the UPI apps → Pay unlocks.
    const gpay = page.locator('.upi-app', { hasText: 'Google Pay' });
    await gpay.click();
    await expect(gpay).toHaveAttribute('aria-pressed', 'true');
    await expect(pay).toBeEnabled();
    await expect(pay).toContainText('Pay ₹1,998');

    await pay.click();

    // ---------------------------------------------------------------- Success
    await expect(page).toHaveURL(/\/success$/, { timeout: 15_000 });
    await expect(
      page.getByRole('heading', { level: 1, name: "It's on its way, Aarav!" }),
    ).toBeVisible();

    const orderId = page.getByTestId('order-id');
    await expect(orderId).toHaveText(/^NIMBU-[A-HJ-NP-Z2-9]{6}$/);

    const meta = page.locator('.success-meta');
    await expect(meta).toContainText('₹1,998');
    await expect(meta).toContainText('UPI · Google Pay');
    await expect(meta).toContainText(await orderId.innerText());
    await expect(meta).toContainText(/\d{2} [A-Z][a-z]{2} \d{4} · \d{1,2}:\d{2}\s?(am|pm)/);

    // Items summary, breakdown and estimated delivery.
    await expect(
      page.getByRole('heading', { name: '2 items, packed with care' }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Chai Chaupal Cup Set' })).toBeVisible();
    const successCard = page.locator('.success-card');
    await expect(breakdownRow(successCard, 'Coupon discount (TANGY200)')).toHaveText('− ₹200');
    await expect(breakdownRow(successCard, 'Delivery fee')).toContainText('FREE');
    await expect(breakdownRow(successCard, 'Amount paid')).toHaveText('₹1,998');
    await expect(page.locator('.success-side')).toContainText('Bandra West');

    // The bag is cleared and the header count reflects it immediately.
    await expect(page.getByRole('link', { name: /Open bag, 0 items/ })).toBeVisible();

    // Continue shopping returns to the listing with an empty bag.
    await page.getByRole('link', { name: /Continue shopping/ }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Good things. Tangy prices.' }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: /Open bag, 0 items/ })).toBeVisible();
    await expect(page.getByText('Showing 16 of 16 finds')).toBeVisible();

    expect(errors).toEqual([]);
  });
});
