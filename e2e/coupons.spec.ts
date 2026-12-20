import { expect, test } from '@playwright/test';
import { breakdownRow, couponCard, line, seedStore, watchForErrors } from './helpers';

test.describe('Coupons screen', () => {
  test('splits offers, validates manual codes, applies one coupon at a time and updates the bag', async ({
    page,
    context,
  }) => {
    const errors = watchForErrors(page);
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await seedStore(page, { items: [line.chaiSet2()] }); // ₹1,099 bag

    await page.goto('/coupons');
    await expect(
      page.getByRole('heading', { level: 1, name: 'A little less on your bag.' }),
    ).toBeVisible();

    // Split into Available / Unavailable with live counts.
    await expect(page.locator('.coupon-card.is-available')).toHaveCount(3);
    await expect(page.locator('.coupon-card.is-unavailable')).toHaveCount(4);
    await expect(page.locator('.coupon-card.is-available .coupon-code')).toHaveText([
      'TANGY200',
      'NIMBU10',
      'WEEKEND100',
    ]);

    // Every needed detail is on the ticket: code, title, description, min order, expiry.
    const tangy = couponCard(page, 'TANGY200');
    await expect(tangy.locator('.coupon-title')).toHaveText('Tangy ₹200 off');
    await expect(tangy.locator('.coupon-desc')).toContainText('Flat ₹200 off when your bag crosses ₹999.');
    await expect(tangy.locator('.coupon-meta')).toContainText('Min. order ₹999');
    await expect(tangy.locator('.coupon-meta')).toContainText('Valid till 31 Mar 2028');
    await expect(tangy.locator('.coupon-apply')).toHaveText('Apply & save ₹200');

    // Uncapped percentage vs capped percentage: NIMBU10 is 10% of ₹1,099 → ₹110; BIGSIP is capped.
    const nimbu = couponCard(page, 'NIMBU10');
    await expect(nimbu.locator('.coupon-stub__value')).toHaveText('10%');
    await expect(nimbu.locator('.coupon-stub__sub')).toHaveText('up to ₹150');
    await expect(nimbu.locator('.coupon-apply')).toHaveText('Apply & save ₹110');
    const bigsip = couponCard(page, 'BIGSIP');
    await expect(bigsip.locator('.coupon-stub__value')).toHaveText('15%');
    await expect(bigsip.locator('.coupon-stub__sub')).toHaveText('up to ₹300');

    // Unavailable offers explain exactly why, in plain numbers.
    await expect(bigsip.locator('.unavailable-badge')).toHaveText('Locked');
    await expect(bigsip.locator('.coupon-reason')).toHaveText('Add ₹400 more to unlock');
    await expect(couponCard(page, 'HOME20').locator('.coupon-reason')).toHaveText(
      'Add ₹1,400 more to unlock',
    );
    await expect(couponCard(page, 'LOYALTY250').locator('.coupon-reason')).toHaveText(
      'Add ₹900 more to unlock',
    );
    await expect(bigsip.locator('.coupon-apply')).toHaveCount(0);

    const sorry = couponCard(page, 'SORRY50');
    await expect(sorry.locator('.unavailable-badge')).toHaveText('Expired');
    await expect(sorry.locator('.coupon-reason')).toHaveText('Expired on 31 Dec 2025');
    await expect(sorry.locator('.coupon-apply')).toHaveCount(0);

    // "Best offer" highlights the biggest saving on this bag — only once.
    await expect(tangy.locator('.best-badge')).toHaveText('Best offer');
    await expect(page.locator('.best-badge')).toHaveCount(1);

    // Expandable terms & conditions.
    const termsToggle = nimbu.locator('.terms-toggle');
    const terms = nimbu.locator('#terms-NIMBU10');
    await expect(termsToggle).toHaveAttribute('aria-expanded', 'false');
    await termsToggle.click();
    await expect(termsToggle).toHaveAttribute('aria-expanded', 'true');
    await expect(terms).toBeVisible();
    await expect(terms).toContainText('Maximum discount of ₹150.');
    await expect(terms).toContainText('Cannot be combined with any other coupon.');
    await termsToggle.click();
    await expect(termsToggle).toHaveAttribute('aria-expanded', 'false');

    // Copy code → clipboard, toast and a temporary "Copied!" label.
    await nimbu.locator('.copy-btn').click();
    await expect(page.locator('.toast')).toContainText('Coupon code NIMBU10 copied.');
    await expect(nimbu.locator('.copy-btn')).toContainText('Copied!');
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe('NIMBU10');

    // ------------------------------------------------- Manual code validation
    const input = page.locator('#coupon-code');
    const submit = page.locator('.coupon-entry__form button[type="submit"]');

    await input.fill('save50');
    await expect(input).toHaveValue('SAVE50');
    await submit.click();
    await expect(page.locator('#coupon-code-error')).toContainText(
      "“SAVE50” isn't a valid coupon code. Check the spelling and try again.",
    );
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(page).toHaveURL(/\/coupons$/);

    // A real code that the bag hasn't unlocked yet explains the gap.
    await input.fill('home20');
    await submit.click();
    await expect(page.locator('#coupon-code-error')).toContainText('Add ₹1,400 more to unlock');

    // Lowercase + punctuation are normalized while typing, and the error clears.
    await input.fill('tangy-200');
    await expect(input).toHaveValue('TANGY200');
    await expect(page.locator('#coupon-code-error')).toHaveCount(0);

    await submit.click();

    // Applying returns to the bag with updated totals.
    await expect(page).toHaveURL(/\/bag$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Almost yours.' })).toBeVisible();

    let aside = page.getByRole('complementary', { name: 'Order summary' });
    await expect(aside.locator('.applied-coupon')).toContainText('TANGY200 applied');
    await expect(aside.locator('.applied-coupon')).toContainText('You saved ₹200');
    await expect(breakdownRow(aside, 'Total MRP')).toHaveText('₹1,499');
    await expect(breakdownRow(aside, 'Product discount')).toHaveText('− ₹400');
    await expect(breakdownRow(aside, 'Coupon discount (TANGY200)')).toHaveText('− ₹200');
    // ₹1,099 − ₹200 = ₹899 → delivery ₹49 applies.
    await expect(breakdownRow(aside, 'Delivery fee')).toHaveText('₹49');
    await expect(breakdownRow(aside, 'Amount payable')).toHaveText('₹948');
    await expect(aside.locator('.delivery-meter')).toContainText('Add ₹100 more for free delivery');

    // Removing the coupon restores the original totals.
    await page.getByRole('button', { name: 'Remove coupon TANGY200' }).click();
    await expect(page.locator('.toast')).toContainText(
      'Coupon TANGY200 removed. You can reapply it any time.',
    );
    await expect(aside.locator('.applied-coupon')).toHaveCount(0);
    await expect(breakdownRow(aside, 'Coupon discount (TANGY200)')).toHaveCount(0);
    await expect(breakdownRow(aside, 'Amount payable')).toHaveText('₹1,099');
    await expect(breakdownRow(aside, 'Delivery fee')).toContainText('FREE');

    // ------------------------------------- One coupon at a time (replacement)
    // With no coupon applied the summary shows "Find your best deal"; once applied it becomes "View all coupons".
    await aside.getByRole('link', { name: /Find your best deal/ }).click();
    await expect(page).toHaveURL(/\/coupons$/);
    await expect(tangy.locator('.coupon-apply')).toHaveText('Apply & save ₹200');

    // Apply the best offer from the ticket, then come back and pick a different one.
    await tangy.locator('.coupon-apply').click();
    await expect(page).toHaveURL(/\/bag$/);
    aside = page.getByRole('complementary', { name: 'Order summary' });
    await expect(aside.locator('.applied-coupon')).toContainText('TANGY200 applied');

    await aside.getByRole('link', { name: /View all coupons/ }).click();
    await expect(page).toHaveURL(/\/coupons$/);
    await expect(tangy).toHaveClass(/is-applied/);
    await expect(tangy.locator('.applied-badge')).toHaveText('Applied');
    await expect(tangy.locator('.coupon-apply')).toHaveCount(0);
    await expect(couponCard(page, 'NIMBU10').locator('.coupon-apply')).toHaveText(
      'Apply & save ₹110',
    );

    await couponCard(page, 'NIMBU10').locator('.coupon-apply').click();
    await expect(page).toHaveURL(/\/bag$/);

    aside = page.getByRole('complementary', { name: 'Order summary' });
    await expect(aside.locator('.applied-coupon')).toContainText('NIMBU10 applied');
    await expect(aside.locator('.applied-coupon')).not.toContainText('TANGY200');
    // Only one coupon ever applies: ₹1,099 − ₹110 = ₹989 → + ₹49 delivery → ₹1,038.
    await expect(breakdownRow(aside, 'Coupon discount (NIMBU10)')).toHaveText('− ₹110');
    await expect(breakdownRow(aside, 'Coupon discount (TANGY200)')).toHaveCount(0);
    await expect(breakdownRow(aside, 'Delivery fee')).toHaveText('₹49');
    await expect(breakdownRow(aside, 'Amount payable')).toHaveText('₹1,038');
    await expect(aside.locator('.delivery-meter')).toContainText('Add ₹10 more for free delivery');

    // The applied coupon is persisted for refreshes.
    await page.reload();
    const asideAfterReload = page.getByRole('complementary', { name: 'Order summary' });
    await expect(asideAfterReload.locator('.applied-coupon')).toContainText('NIMBU10 applied');
    await expect(breakdownRow(asideAfterReload, 'Amount payable')).toHaveText('₹1,038');

    expect(errors).toEqual([]);
  });

  test('empty bag: shows a notice, locks every offer and explains the first unlock', async ({
    page,
  }) => {
    await page.goto('/coupons');

    await expect(page.locator('.notice-banner')).toContainText('Your bag is empty right now.');
    await expect(page.locator('.coupon-card.is-available')).toHaveCount(0);
    await expect(page.locator('.coupon-card.is-unavailable')).toHaveCount(7);
    await expect(page.locator('.coupon-none')).toContainText('No offers unlocked yet.');
    await expect(page.locator('.coupon-none')).toContainText(
      'Add ₹499 more to your bag to unlock your first offer.',
    );

    // Manual entry against an empty bag still gives a useful reason.
    await page.locator('#coupon-code').fill('nimbu10');
    await page.locator('.coupon-entry__form button[type="submit"]').click();
    await expect(page.locator('#coupon-code-error')).toContainText('Add ₹499 more to unlock');

    // The sidebar summary mirrors the empty bag.
    const aside = page.getByRole('complementary', { name: 'Bag summary' });
    await expect(breakdownRow(aside, 'Bag total')).toHaveText('₹0');
    await expect(breakdownRow(aside, 'To pay')).toHaveText('₹0');
  });
});
