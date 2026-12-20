import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { seedStore, sampleOrder, watchForErrors } from './helpers';

test.describe('Payment success screen', () => {
  test('shows a complete order summary, downloads a receipt file and shares the order', async ({
    page,
    context,
  }) => {
    const errors = watchForErrors(page);
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await seedStore(page, { lastOrder: sampleOrder });
    await page.goto('/success');

    // Success state with order ID, amount, payment method, date and time.
    await expect(
      page.getByRole('heading', { level: 1, name: "It's on its way, Aarav!" }),
    ).toBeVisible();
    await expect(page.getByTestId('order-id')).toHaveText('NIMBU-TEST01');
    const meta = page.locator('.success-meta');
    await expect(meta).toContainText('NIMBU-TEST01');
    await expect(meta).toContainText('₹2,497');
    await expect(meta).toContainText('UPI · Google Pay');
    await expect(meta).toContainText('20 Dec 2026');
    await expect(meta).toContainText(/\d{1,2}:\d{2}\s?(am|pm)/);

    // Items summary, breakdown and estimated delivery.
    await expect(page.getByRole('heading', { name: '3 items, packed with care' })).toBeVisible();
    const itemsCard = page.locator('.success-card').first();
    await expect(itemsCard).toContainText('Dhoop Chhaon Candle');
    await expect(itemsCard).toContainText('Sardi Special Knit Throw');
    await expect(itemsCard).toContainText('×2');
    await expect(itemsCard).toContainText('Coupon discount (BIGSIP)');
    const side = page.locator('.success-side');
    await expect(side).toContainText('Delivering to Home');
    await expect(side).toContainText('Bandra West');
    await expect(side).toContainText('12 PM – 4 PM');

    // Download receipt → a real .txt file named after the order, with every key detail.
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Download receipt/ }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('nimbu-receipt-NIMBU-TEST01.txt');
    const filePath = await download.path();
    const receipt = fs.readFileSync(filePath, 'utf8');
    expect(receipt).toContain('NIMBU. — ORDER RECEIPT');
    expect(receipt).toContain('Order ID       : NIMBU-TEST01');
    expect(receipt).toContain('Payment method : UPI · Google Pay');
    expect(receipt).toContain('2 x Dhoop Chhaon Candle');
    expect(receipt).toContain('1 x Sardi Special Knit Throw');
    expect(receipt).toContain('Coupon (BIGSIP)');
    expect(receipt).toContain('AMOUNT PAID              ₹2,497');
    expect(receipt).toContain('Aarav Sharma');
    expect(receipt).toContain('402, Sea Breeze Apartments, 14th Road');
    expect(receipt).toMatch(/Estimated delivery: .*22 Dec,? 2026 \| 12 PM – 4 PM/);
    expect(receipt).toContain('This is a demo receipt. No real payment was processed.');

    // Share order → clipboard fallback, "Shared!" state and a toast.
    await page.getByRole('button', { name: /Share order/ }).click();
    await expect(page.getByRole('button', { name: /Shared!/ })).toBeVisible();
    await expect(page.locator('.toast')).toContainText(
      'Order summary copied — paste it anywhere to share.',
    );
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    expect(clip).toBe(
      'My Nimbu order NIMBU-TEST01 is confirmed! ₹2,497 paid via UPI · Google Pay. 3 items on the way.',
    );

    // Continue shopping leads back to the listing.
    await expect(page.getByRole('link', { name: /Continue shopping/ })).toHaveAttribute(
      'href',
      '/',
    );
    expect(errors).toEqual([]);
  });

  test('with no recent order the screen offers a polite detour', async ({ page }) => {
    await page.goto('/success');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Nothing to show here yet.' }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: /Start shopping/ })).toHaveAttribute(
      'href',
      '/#catalogue',
    );
    await expect(page.getByTestId('order-id')).toHaveCount(0);
  });
});
