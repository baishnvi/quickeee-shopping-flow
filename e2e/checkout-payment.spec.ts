import { expect, test } from '@playwright/test';
import { breakdownRow, line, payButton, seedStore, watchForErrors } from './helpers';

test.describe('Checkout & payment', () => {
  test('UPI: inline validation, fail@upi mock failure, retry, switch method, then succeed with PhonePe', async ({
    page,
  }) => {
    const errors = watchForErrors(page);
    await seedStore(page, { items: [line.candle()] }); // ₹649 + ₹49 delivery = ₹698
    await page.goto('/checkout');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Almost at your doorstep.' }),
    ).toBeVisible();
    const pay = payButton(page);
    await expect(pay).toContainText('Pay ₹698');
    await expect(pay).toBeDisabled();

    // Invalid UPI ID → clear inline error on blur; Pay stays locked.
    const upiInput = page.locator('#upi-id');
    await upiInput.fill('aarav');
    await upiInput.blur();
    await expect(page.locator('#upi-id-error')).toContainText(
      "That UPI ID doesn't look right. Try a format like aarav@okhdfc.",
    );
    await expect(upiInput).toHaveAttribute('aria-invalid', 'true');
    await expect(pay).toBeDisabled();

    // Valid UPI ID clears the error and unlocks Pay.
    await upiInput.fill('aarav@okhdfc');
    await expect(page.locator('#upi-id-error')).toHaveCount(0);
    await expect(upiInput).toHaveAttribute('aria-invalid', 'false');
    await expect(pay).toBeEnabled();

    // Picking a UPI app is enough on its own (the typed ID is cleared).
    const gpay = page.locator('.upi-app', { hasText: 'Google Pay' });
    await gpay.click();
    await expect(gpay).toHaveAttribute('aria-pressed', 'true');
    await expect(upiInput).toHaveValue('');
    await expect(pay).toBeEnabled();

    // The built-in demo tip fills the mock-failure UPI ID.
    await page.locator('button.inline-code', { hasText: 'fail@upi' }).click();
    await expect(upiInput).toHaveValue('fail@upi');
    await expect(gpay).toHaveAttribute('aria-pressed', 'false');
    await expect(pay).toBeEnabled();
    await expect(pay).toContainText('Pay ₹698');

    // Pay → processing overlay.
    await pay.click();
    await expect(
      page.getByRole('alertdialog', { name: 'Processing your payment…' }),
    ).toBeVisible();
    await expect(page.locator('.processing-card')).toContainText('Confirming ₹698 via UPI · fail@upi.');

    // Mock failure modal, with the bag untouched.
    const failureTitle = "Your payment didn't go through.";
    const failure = page.getByRole('dialog', { name: failureTitle });
    await expect(failure).toBeVisible({ timeout: 10_000 });
    await expect(failure.getByRole('alert')).toContainText(
      'declined this UPI ID (mock failure)',
    );
    await expect(failure.locator('.failure-meta')).toContainText('₹698');
    await expect(failure.locator('.failure-meta')).toContainText('UPI · fail@upi');
    await expect(page).toHaveURL(/\/checkout$/);
    await expect(page.getByRole('link', { name: /Open bag, 1 item/ })).toBeVisible();

    // Retry payment → processes and declines again (fail@upi always fails).
    await failure.getByRole('button', { name: /Retry payment/ }).click();
    await expect(
      page.getByRole('alertdialog', { name: 'Processing your payment…' }),
    ).toBeVisible();
    await expect(failure).toBeVisible({ timeout: 10_000 });
    await expect(failure.getByRole('alert')).toContainText('declined this UPI ID (mock failure)');

    // Change payment method → failure closes, the failing ID is cleared, Pay locks again.
    await failure.getByRole('button', { name: 'Change payment method' }).click();
    await expect(failure).toBeHidden();
    await expect(upiInput).toHaveValue('');
    await expect(pay).toBeDisabled();
    await expect(page.locator('#upi-id-error')).toHaveCount(0);

    // Pick PhonePe this time and pay → success.
    const phonepe = page.locator('.upi-app', { hasText: 'PhonePe' });
    await phonepe.click();
    await expect(phonepe).toHaveAttribute('aria-pressed', 'true');
    await expect(pay).toBeEnabled();
    await pay.click();

    await expect(page).toHaveURL(/\/success$/, { timeout: 15_000 });
    await expect(page.getByTestId('order-id')).toHaveText(/^NIMBU-[A-HJ-NP-Z2-9]{6}$/);
    const meta = page.locator('.success-meta');
    await expect(meta).toContainText('₹698');
    await expect(meta).toContainText('UPI · PhonePe');
    await expect(page.getByRole('link', { name: /Open bag, 0 items/ })).toBeVisible();

    // Only the safe, minimal payment preference is remembered.
    const stored = await page.evaluate(() => JSON.parse(window.localStorage.getItem('nimbu.store.v1') ?? '{}'));
    expect(stored.lastPayment).toEqual({ method: 'upi', upiApp: 'phonepe' });
    expect(stored.lastOrder).toMatchObject({
      amountPaid: 698,
      paymentMethod: 'upi',
      paymentLabel: 'UPI · PhonePe',
    });
    expect(errors).toEqual([]);
  });

  test('Card: saved masked demo cards, grouped manual entry, network detection, inline errors and no stored card data', async ({
    page,
  }) => {
    const errors = watchForErrors(page);
    await seedStore(page, { items: [line.candle()] });
    await page.goto('/checkout');

    await page.getByRole('tab', { name: /^Card/ }).click();
    const pay = payButton(page);
    await expect(pay).toContainText('Pay ₹698');
    await expect(pay).toBeDisabled();

    // Saved cards are shown masked only — the full demo PAN is not in the page yet.
    const savedCards = page.locator('.saved-card');
    await expect(savedCards).toHaveCount(3);
    await expect(savedCards.nth(0)).toContainText('HDFC Bank Visa');
    await expect(savedCards.nth(0)).toContainText('•••• •••• •••• 4242');
    await expect(savedCards.nth(1)).toContainText('ICICI Bank Mastercard');
    await expect(savedCards.nth(2)).toContainText('SBI RuPay');
    await expect(page.locator('body')).not.toContainText('4242 4242 4242 4242');

    const number = page.locator('#card-number');
    const expiry = page.locator('#card-expiry');
    const cvv = page.locator('#card-cvv');
    const name = page.locator('#card-name');

    // Picking a saved demo card fills the form, detects Visa and unlocks Pay.
    await savedCards.nth(0).click();
    await expect(savedCards.nth(0)).toHaveAttribute('aria-pressed', 'true');
    await expect(number).toHaveValue('4242 4242 4242 4242');
    await expect(expiry).toHaveValue('12/34');
    await expect(cvv).toHaveValue('123');
    await expect(name).toHaveValue('AARAV SHARMA');
    await expect(page.getByText('Detected Visa', { exact: true })).toBeAttached();
    await expect(pay).toBeEnabled();

    // Manual entry: digits regroup in fours, network is detected live, saved-card choice drops.
    await number.fill('5555555555554444');
    await expect(number).toHaveValue('5555 5555 5555 4444');
    await expect(page.getByText('Detected Mastercard', { exact: true })).toBeAttached();
    await expect(savedCards.nth(0)).toHaveAttribute('aria-pressed', 'false');

    await number.fill('6070000000000002');
    await expect(number).toHaveValue('6070 0000 0000 0002');
    await expect(page.getByText('Detected RuPay', { exact: true })).toBeAttached();

    // Invalid card number → inline error and Pay disabled.
    await number.fill('4242424242424241');
    await expiry.click();
    await expect(page.locator('#card-number-error')).toContainText(
      "This card number doesn't look right. Please check the digits.",
    );
    await expect(pay).toBeDisabled();

    // Invalid month, short CVV and empty name each explain themselves.
    await expiry.fill('1330');
    await cvv.click();
    await expect(page.locator('#card-expiry-error')).toContainText(
      "That month doesn't exist. Use 01 to 12.",
    );
    await cvv.fill('12');
    await name.click();
    await expect(page.locator('#card-cvv-error')).toContainText(
      'CVV is the 3-digit code on the back of your card.',
    );
    await name.fill('');
    await expiry.click();
    await number.click();
    await expect(page.locator('#card-name-error')).toContainText('Enter the name on your card.');
    await expect(pay).toBeDisabled();

    // Fix every field by hand with a Mastercard.
    await number.fill('5555555555554444');
    await expect(page.getByText('Detected Mastercard', { exact: true })).toBeAttached();
    await expiry.fill('0933');
    await expect(expiry).toHaveValue('09/33');
    await cvv.fill('737');
    await name.fill('Aarav Sharma');
    await expect(name).toHaveValue('AARAV SHARMA');
    await expect(page.locator('#card-number-error')).toHaveCount(0);
    await expect(page.locator('#card-expiry-error')).toHaveCount(0);
    await expect(page.locator('#card-cvv-error')).toHaveCount(0);
    await expect(page.locator('#card-name-error')).toHaveCount(0);
    await expect(pay).toBeEnabled();
    await expect(pay).toContainText('Pay ₹698');

    // CVV can be revealed and hidden again; it is masked by default.
    await expect(cvv).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show CVV' }).click();
    await expect(cvv).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Hide CVV' }).click();
    await expect(cvv).toHaveAttribute('type', 'password');

    await pay.click();
    await expect(page).toHaveURL(/\/success$/, { timeout: 15_000 });
    await expect(page.getByTestId('order-id')).toHaveText(/^NIMBU-/);
    const meta = page.locator('.success-meta');
    await expect(meta).toContainText('Mastercard · •••• 4444');
    await expect(meta).toContainText('₹698');
    await expect(page.locator('body')).not.toContainText('5555 5555 5555 4444');

    // Only the masked label and the method are persisted — never the PAN, expiry, CVV or name.
    const raw = await page.evaluate(() => window.localStorage.getItem('nimbu.store.v1') ?? '');
    const stored = JSON.parse(raw);
    expect(stored.lastPayment).toEqual({ method: 'card' });
    expect(stored.lastOrder).toMatchObject({
      paymentMethod: 'card',
      paymentLabel: 'Mastercard · •••• 4444',
      amountPaid: 698,
    });
    expect(raw).not.toContain('5555 5555 5555 4444');
    expect(raw).not.toContain('5555555555554444');
    expect(raw).not.toContain('AARAV SHARMA');
    expect(raw).not.toMatch(/cvv|cardNumber|cardExpiry/i);
    expect(errors).toEqual([]);
  });

  test('Net Banking (quick picks + full list) and Cash on Delivery under ₹5,000', async ({
    page,
  }) => {
    const errors = watchForErrors(page);
    await seedStore(page, { items: [line.candle()] });
    await page.goto('/checkout');

    await page.getByRole('tab', { name: /^Net Banking/ }).click();
    const pay = payButton(page);
    await expect(pay).toBeDisabled();

    // Quick picks.
    const picks = page.locator('.bank-pick');
    await expect(picks).toHaveCount(4);
    await expect(picks.nth(0)).toContainText('HDFC Bank');
    await expect(picks.nth(1)).toContainText('ICICI Bank');
    await expect(picks.nth(2)).toContainText('State Bank of India');
    await expect(picks.nth(3)).toContainText('Axis Bank');
    await picks.nth(0).click();
    await expect(picks.nth(0)).toHaveAttribute('aria-pressed', 'true');
    await expect(pay).toBeEnabled();
    await expect(page.locator('.field-success')).toContainText('HDFC Bank selected.');

    // Full bank list stays in sync with the quick picks.
    const bankSelect = page.locator('#bank-select');
    expect(await bankSelect.locator('option').count()).toBeGreaterThanOrEqual(12);
    await bankSelect.selectOption('kotak');
    await expect(page.locator('.field-success')).toContainText('Kotak Mahindra Bank selected.');
    await expect(picks.nth(0)).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('.bank-pick[aria-pressed="true"]')).toHaveCount(0);

    await bankSelect.selectOption('');
    await expect(pay).toBeDisabled();
    await expect(page.getByText('Pick a bank to continue.', { exact: false })).toBeVisible();

    // Paying through Net Banking succeeds with the full bank name.
    await bankSelect.selectOption('sbi');
    await expect(page.locator('.field-success')).toContainText('State Bank of India selected.');
    await expect(pay).toBeEnabled();
    await pay.click();
    await expect(page).toHaveURL(/\/success$/, { timeout: 15_000 });
    const meta = page.locator('.success-meta');
    await expect(meta).toContainText('Net Banking · State Bank of India');
    await expect(meta).toContainText('₹698');
    const stored = await page.evaluate(() => JSON.parse(window.localStorage.getItem('nimbu.store.v1') ?? '{}'));
    expect(stored.lastPayment).toEqual({ method: 'netbanking', bankId: 'sbi' });
    expect(stored.lastOrder).toMatchObject({
      paymentMethod: 'netbanking',
      paymentLabel: 'Net Banking · State Bank of India',
      amountPaid: 698,
    });
    expect(errors).toEqual([]);
  });

  test('Cash on Delivery is available under ₹5,000 and places a COD order', async ({ page }) => {
    const errors = watchForErrors(page);
    await seedStore(page, { items: [line.candle()], lastPayment: { method: 'cod' } });
    await page.goto('/checkout');

    // The remembered method restores the COD tab.
    const codTab = page.getByRole('tab', { name: /^Cash on Delivery/ });
    await expect(codTab).toBeEnabled();
    await expect(codTab).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('.checkout-cod-note')).toContainText(
      'Cash on Delivery is available on this order.',
    );

    const pay = payButton(page);
    await expect(pay).toContainText('Place COD order · ₹698');
    await expect(pay).toBeEnabled();
    await expect(page.getByRole('heading', { name: 'Pay ₹698 when it arrives.' })).toBeVisible();

    await pay.click();
    await expect(page).toHaveURL(/\/success$/, { timeout: 15_000 });
    const meta = page.locator('.success-meta');
    await expect(meta).toContainText('Cash on Delivery');
    await expect(meta).toContainText('₹698');
    await expect(page.locator('.success-card').first()).toContainText('Amount paid');
    expect(errors).toEqual([]);
  });

  test('Cash on Delivery is blocked at ₹5,000+, then unlocks when a manual HOME20 coupon lowers the total', async ({
    page,
  }) => {
    const errors = watchForErrors(page);
    // 2 × Set of 4 (₹3,198) + 2 × Planter (₹1,798) + Sticky Notes (₹199) = ₹5,195.
    await seedStore(page, {
      items: [line.chaiSet4(2), line.planter(2), line.stickyNotes()],
    });
    await page.goto('/checkout');

    const codTab = page.getByRole('tab', { name: /^Cash on Delivery/ });
    const pay = payButton(page);
    await expect(pay).toContainText('Pay ₹5,195');
    await expect(pay).toBeDisabled();
    await expect(codTab).toBeDisabled();
    await expect(codTab).toContainText('Unavailable at this total');
    await expect(page.locator('.checkout-cod-note')).toContainText(
      'Cash on Delivery is unavailable on this order (limit ₹5,000).',
    );

    // Apply HOME20 by hand on the coupons screen: 20% of ₹5,195 = ₹1,039 → capped at ₹500.
    await page.goto('/coupons');
    await page.locator('#coupon-code').fill('home20');
    await page.locator('.coupon-entry__form button[type="submit"]').click();
    await expect(page).toHaveURL(/\/bag$/);
    await expect(page.locator('.toast')).toContainText('Coupon HOME20 applied — you saved ₹500!');

    const aside = page.getByRole('complementary', { name: 'Order summary' });
    await expect(aside.locator('.applied-coupon')).toContainText('HOME20 applied');
    await expect(breakdownRow(aside, 'Product discount')).toHaveText('− ₹2,080');
    await expect(breakdownRow(aside, 'Coupon discount (HOME20)')).toHaveText('− ₹500');
    await expect(breakdownRow(aside, 'Amount payable')).toHaveText('₹4,695');

    await aside.getByRole('link', { name: /Proceed to checkout/ }).click();
    await expect(page).toHaveURL(/\/checkout/);

    // ₹4,695 is under the ₹5,000 limit → COD unlocks and the pay button shows the exact amount.
    await expect(page.locator('.checkout-cod-note')).toContainText(
      'Cash on Delivery is available on this order.',
    );
    await expect(codTab).toBeEnabled();
    await expect(pay).toContainText('Pay ₹4,695');
    await codTab.click();
    await expect(codTab).toHaveAttribute('aria-selected', 'true');
    await expect(pay).toContainText('Place COD order · ₹4,695');
    await expect(pay).toBeEnabled();
    await expect(page.getByRole('heading', { name: 'Pay ₹4,695 when it arrives.' })).toBeVisible();

    await pay.click();
    await expect(page).toHaveURL(/\/success$/, { timeout: 15_000 });
    const meta = page.locator('.success-meta');
    await expect(meta).toContainText('₹4,695');
    await expect(meta).toContainText('Cash on Delivery');
    const successCard = page.locator('.success-card').first();
    await expect(breakdownRow(successCard, 'Coupon discount (HOME20)')).toHaveText('− ₹500');
    await expect(breakdownRow(successCard, 'Amount paid')).toHaveText('₹4,695');

    const stored = await page.evaluate(() => JSON.parse(window.localStorage.getItem('nimbu.store.v1') ?? '{}'));
    expect(stored.couponCode).toBeNull();
    expect(stored.lastOrder).toMatchObject({
      paymentMethod: 'cod',
      amountPaid: 4695,
      couponCode: 'HOME20',
      couponDiscount: 500,
    });
    expect(errors).toEqual([]);
  });

  test('Address: switch to the saved Work address and add a new one through the modal with validation', async ({
    page,
  }) => {
    const errors = watchForErrors(page);
    await seedStore(page, { items: [line.candle()] });
    await page.goto('/checkout');

    const addressCard = page.locator('.address-card');
    await expect(addressCard).toContainText('Aarav Sharma');
    await expect(addressCard).toContainText('Bandra West');

    // Change → saved addresses list → pick Work → confirm.
    await addressCard.getByRole('button', { name: 'Change' }).click();
    const listDialog = page.getByRole('dialog', { name: 'Where should we deliver?' });
    await expect(listDialog).toBeVisible();
    const savedOptions = listDialog.getByRole('radio');
    await expect(savedOptions).toHaveCount(2);
    await expect(savedOptions.nth(0)).toBeChecked();
    await listDialog.locator('label.address-option').nth(1).click();
    await expect(savedOptions.nth(1)).toBeChecked();
    await listDialog.getByRole('button', { name: /Deliver to this address/ }).click();

    await expect(listDialog).toBeHidden();
    await expect(addressCard).toContainText('Koramangala 7th Block');
    await expect(addressCard).toContainText('Bengaluru, Karnataka — 560095');
    await expect(page.locator('.toast')).toContainText('Delivering to your work address in Bengaluru.');

    // Add a new address: the modal validates before saving.
    await page.locator('.add-address-inline').click();
    const pickerDialog = page.getByRole('dialog', { name: 'Where should we deliver?' });
    await expect(pickerDialog).toBeVisible();
    await pickerDialog.locator('.add-address-btn').click();
    const formDialog = page.getByRole('dialog', { name: 'Add a delivery address' });
    await expect(formDialog).toBeVisible();

    await formDialog.getByRole('button', { name: /Save & deliver here/ }).click();
    await expect(formDialog.locator('[role="alert"]')).toHaveCount(6);
    await expect(formDialog.locator('#address-fullName-error')).toContainText(
      'Please enter your full name.',
    );
    await expect(formDialog.locator('#address-phone-error')).toContainText(
      'Enter a valid 10-digit mobile number.',
    );
    await expect(formDialog.locator('#address-pincode-error')).toContainText(
      'Enter a valid 6-digit pincode.',
    );
    await expect(formDialog).toBeVisible(); // nothing was saved

    await formDialog.locator('#address-fullName').fill('Meera Iyer');
    await formDialog.locator('#address-phone').fill('9123456780');
    await formDialog.locator('#address-pincode').fill('411001');
    await formDialog.locator('#address-line1').fill('Flat 7B, Mango Tree Residency');
    await formDialog.locator('#address-line2').fill('Koregaon Park');
    await formDialog.locator('#address-city').fill('Pune');
    await formDialog.locator('#address-state').fill('Maharashtra');
    await formDialog.locator('label.label-option', { hasText: 'Work' }).click();
    await expect(formDialog.locator('[role="alert"]')).toHaveCount(0);

    await formDialog.getByRole('button', { name: /Save & deliver here/ }).click();
    await expect(formDialog).toBeHidden();
    await expect(page.locator('.toast')).toContainText('New address saved — delivering to Pune.');
    await expect(addressCard).toContainText('Meera Iyer');
    await expect(addressCard).toContainText('Flat 7B, Mango Tree Residency, Koregaon Park');
    await expect(addressCard).toContainText('Pune, Maharashtra — 411001');
    await expect(addressCard).toContainText('Phone: +91 91234 56780');

    // The new address is selected and persisted with the bag.
    const stored = await page.evaluate(() => JSON.parse(window.localStorage.getItem('nimbu.store.v1') ?? '{}'));
    expect(stored.addresses).toHaveLength(3);
    expect(stored.addresses[2]).toMatchObject({ fullName: 'Meera Iyer', city: 'Pune', label: 'Work' });
    expect(stored.selectedAddressId).toBe(stored.addresses[2].id);

    // A refresh keeps the chosen address on the checkout.
    await page.reload();
    await expect(page.locator('.address-card')).toContainText('Meera Iyer');
    await expect(page.locator('.address-card')).toContainText('Pune, Maharashtra — 411001');
    expect(errors).toEqual([]);
  });

  test('empty bag: checkout shows a friendly detour back to the shop', async ({ page }) => {
    await page.goto('/checkout');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Your bag is waiting to be filled.' }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: /Browse the goods/ })).toHaveAttribute(
      'href',
      '/#catalogue',
    );
    await expect(page.locator('.mobile-paybar')).toBeHidden();

    await page.getByRole('link', { name: /Browse the goods/ }).click();
    await expect(page).toHaveURL(/\/#catalogue$/);
    await expect(page.getByText('Showing 16 of 16 finds')).toBeVisible();
  });
});
