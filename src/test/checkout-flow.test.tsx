import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_ADDRESSES } from '../data/addresses';
import { formatDeliveryDate, getDeliveryDateOptions } from '../lib/delivery';
import { buildShareText } from '../lib/receipt';
import type { Order } from '../types';
import {
  breakdown,
  candle,
  chaiSet4,
  planter,
  readStore,
  renderApp,
  seedStore,
  stickyNotes,
  textOf,
  toastText,
} from './utils';

const FAILURE_WAIT = { timeout: 4500 };
const SUCCESS_WAIT = { timeout: 5000 };

const hint = () => textOf(document.getElementById('checkout-pay-hint'));
const metaText = () => textOf(document.querySelector('.success-meta'));
const addressSection = () =>
  textOf(screen.getByRole('heading', { name: 'Delivery address' }).closest('section'));

describe('Checkout screen — layout, address and delivery slot', () => {
  it('shows an empty state with a route back to the shop when the bag is empty', () => {
    renderApp('/checkout');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Your bag is waiting to be filled.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Browse the goods/ })).toHaveAttribute(
      'href',
      '/#catalogue',
    );
    expect(document.querySelector('.mobile-paybar')).toBeNull();
  });

  it('shows saved address, slot picker, payment tabs, summary and both pay buttons; supports changing and adding addresses', async () => {
    seedStore({ items: [candle()] }); // ₹649 + ₹49 delivery = ₹698
    const { user } = renderApp('/checkout');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Almost at your doorstep.' }),
    ).toBeInTheDocument();

    // Saved address.
    expect(addressSection()).toContain('Aarav Sharma');
    expect(addressSection()).toContain('402, Sea Breeze Apartments, 14th Road, Bandra West');
    expect(addressSection()).toContain('Mumbai, Maharashtra — 400050');
    expect(addressSection()).toContain('Phone: +91 98765 43210');

    // Delivery slot picker: next three days × three windows, afternoon by default.
    const tomorrow = getDeliveryDateOptions()[0];
    const dateGroup = screen.getByRole('radiogroup', { name: /Choose a day/ });
    const dateRadios = within(dateGroup).getAllByRole('radio');
    expect(dateRadios).toHaveLength(3);
    expect(dateRadios[0]).toHaveAttribute('aria-checked', 'true');
    expect(dateRadios[0]).toHaveTextContent('Tomorrow');
    expect(dateRadios[0]).toHaveTextContent(tomorrow.dateLabel);
    const timeGroup = screen.getByRole('radiogroup', { name: /Choose a time window/ });
    const timeRadios = within(timeGroup).getAllByRole('radio');
    expect(timeRadios).toHaveLength(3);
    expect(timeRadios[1]).toHaveAttribute('aria-checked', 'true');
    expect(timeRadios[1]).toHaveTextContent('Afternoon');
    expect(timeRadios[1]).toHaveTextContent('12 PM – 4 PM');
    const slotSummary = () => textOf(document.querySelector('.slot-summary'));
    expect(slotSummary()).toBe(
      `Arriving ${formatDeliveryDate(tomorrow.date)}, 12 PM – 4 PM`,
    );

    await user.click(timeRadios[2]);
    expect(timeRadios[2]).toHaveAttribute('aria-checked', 'true');
    expect(timeRadios[1]).toHaveAttribute('aria-checked', 'false');
    expect(slotSummary()).toMatch(/, 4 PM – 8 PM$/);

    const secondDay = getDeliveryDateOptions()[1];
    await user.click(dateRadios[1]);
    expect(dateRadios[1]).toHaveAttribute('aria-checked', 'true');
    expect(dateRadios[0]).toHaveAttribute('aria-checked', 'false');
    expect(slotSummary()).toBe(`Arriving ${formatDeliveryDate(secondDay.date)}, 4 PM – 8 PM`);

    // Payment tabs: UPI, Card, Net Banking, Cash on Delivery (all enabled under ₹5,000).
    const tablist = screen.getByRole('tablist', { name: 'Payment method' });
    const tabs = within(tablist).getAllByRole('tab');
    expect(tabs.map((tab) => textOf(tab.querySelector('strong')))).toEqual([
      'UPI',
      'Card',
      'Net Banking',
      'Cash on Delivery',
    ]);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    tabs.forEach((tab) => expect(tab).toBeEnabled());

    // Arrow keys move between payment tabs (roving tabindex).
    tabs[0].focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: /^Card/ })).toHaveAttribute('aria-selected', 'true');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: /^Card/ }));
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: /^UPI/ })).toHaveAttribute('aria-selected', 'true');

    // Final amount is always visible: desktop summary, desktop pay button, mobile pay bar.
    const aside = screen.getByRole('complementary', { name: 'Order summary' });
    expect(breakdown(aside, 'Total MRP')).toBe('₹899');
    expect(breakdown(aside, 'Product discount')).toBe('− ₹250');
    expect(breakdown(aside, 'Delivery fee')).toBe('₹49');
    expect(breakdown(aside, 'Amount payable')).toBe('₹698');
    expect(screen.getByTestId('pay-button-desktop')).toHaveTextContent('Pay ₹698');
    expect(screen.getByTestId('pay-button-desktop')).toBeDisabled();
    expect(screen.getByTestId('pay-button')).toHaveTextContent('Pay ₹698');
    expect(screen.getByTestId('pay-button')).toBeDisabled();
    expect(hint()).toBe('Pick a UPI app or enter your UPI ID to pay.');
    expect(textOf(document.querySelector('.mobile-paybar__total'))).toContain('1 item · Total');
    expect(textOf(document.querySelector('.mobile-paybar__total'))).toContain('₹698');

    // Mobile summary sheet toggle.
    await user.click(screen.getByRole('button', { name: /1 item · Total/ }));
    expect(screen.getByRole('button', { name: /1 item · Total/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(textOf(document.getElementById('mobile-summary'))).toContain('₹698');
    await user.click(screen.getByRole('button', { name: /1 item · Total/ }));
    expect(document.getElementById('mobile-summary')).toBeNull();

    // Change to the saved Work address.
    await user.click(screen.getByRole('button', { name: 'Change' }));
    let dialog = screen.getByRole('dialog', { name: 'Where should we deliver?' });
    const savedRadios = within(dialog).getAllByRole('radio');
    expect(savedRadios).toHaveLength(2);
    expect(savedRadios[0]).toBeChecked();
    await user.click(savedRadios[1]);
    expect(savedRadios[1]).toBeChecked();
    await user.click(within(dialog).getByRole('button', { name: /Deliver to this address/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(addressSection()).toContain('Koramangala 7th Block');
    expect(addressSection()).toContain('Bengaluru, Karnataka — 560095');
    expect(toastText()).toContain('Delivering to your work address in Bengaluru.');
    expect(readStore().selectedAddressId).toBe('addr-work');

    // Add a brand-new address: validation first, then success.
    await user.click(screen.getByRole('button', { name: /Add a new address/ }));
    dialog = screen.getByRole('dialog', { name: 'Where should we deliver?' });
    await user.click(within(dialog).getByRole('button', { name: /Add a new address/ }));
    dialog = screen.getByRole('dialog', { name: 'Add a delivery address' });
    const modal = within(dialog);

    await user.click(modal.getByRole('button', { name: /Save & deliver here/ }));
    expect(modal.getAllByRole('alert')).toHaveLength(6);
    expect(modal.getByText('Please enter your full name.')).toBeInTheDocument();
    expect(modal.getByText('Enter a valid 10-digit mobile number.')).toBeInTheDocument();
    expect(modal.getByText('Enter a valid 6-digit pincode.')).toBeInTheDocument();
    expect(dialog.querySelector('#address-fullName')).toHaveAttribute('aria-invalid', 'true');
    await waitFor(() => expect(dialog.querySelector('#address-fullName')).toHaveFocus());

    await user.type(modal.getByLabelText('Full name'), 'Meera Iyer');
    await user.type(modal.getByLabelText('Phone number'), '9123456780');
    await user.type(modal.getByLabelText('Pincode'), '411001');
    await user.type(modal.getByLabelText('Flat, house no., building'), 'Flat 7B, Mango Tree Residency');
    await user.type(modal.getByLabelText(/Area, street, locality/), 'Koregaon Park');
    await user.type(modal.getByLabelText('City'), 'Pune');
    await user.type(modal.getByLabelText('State'), 'Maharashtra');
    await user.click(modal.getByRole('radio', { name: 'Work' }));
    expect(modal.queryAllByRole('alert')).toHaveLength(0);

    await user.click(modal.getByRole('button', { name: /Save & deliver here/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(toastText()).toContain('New address saved — delivering to Pune.');
    expect(addressSection()).toContain('Meera Iyer');
    expect(addressSection()).toContain('Flat 7B, Mango Tree Residency, Koregaon Park');
    expect(addressSection()).toContain('Pune, Maharashtra — 411001');
    expect(addressSection()).toContain('Phone: +91 91234 56780');

    const store = readStore();
    const addresses = store.addresses as Array<{ id: string; city: string }>;
    expect(addresses).toHaveLength(3);
    expect(addresses[2].city).toBe('Pune');
    expect(store.selectedAddressId).toBe(addresses[2].id);
  });
});

describe('Checkout screen — payment methods', () => {
  it('validates UPI, runs the fail@upi path with retry, switches method and completes the order through to success', async () => {
    seedStore({ items: [candle()] });
    const { user } = renderApp('/checkout');

    const payDesktop = () => screen.getByTestId('pay-button-desktop');
    const payMobile = () => screen.getByTestId('pay-button');
    expect(payDesktop()).toBeDisabled();
    expect(payMobile()).toBeDisabled();

    // Invalid UPI ID → error on blur, Pay stays disabled.
    const upiInput = screen.getByLabelText('UPI ID');
    await user.type(upiInput, 'aarav');
    expect(payDesktop()).toBeDisabled();
    await user.tab();
    expect(screen.getByRole('alert')).toHaveTextContent(
      "That UPI ID doesn't look right. Try a format like aarav@okhdfc.",
    );
    expect(upiInput).toHaveAttribute('aria-invalid', 'true');
    expect(payDesktop()).toBeDisabled();

    // Valid UPI ID → error clears, Pay shows the exact amount and enables.
    await user.clear(upiInput);
    await user.type(upiInput, 'aarav@okhdfc');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(upiInput).toHaveAttribute('aria-invalid', 'false');
    expect(payDesktop()).toBeEnabled();
    expect(payDesktop()).toHaveTextContent('Pay ₹698');
    expect(payMobile()).toHaveTextContent('Pay ₹698');
    expect(hint()).toBe('UPI ID looks good.');

    // Selecting a UPI app clears the typed ID and is enough to pay.
    const gpay = screen.getByRole('button', { name: 'Google Pay' });
    expect(screen.getByRole('button', { name: 'PhonePe' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Paytm' })).toBeInTheDocument();
    await user.click(gpay);
    expect(gpay).toHaveAttribute('aria-pressed', 'true');
    expect(upiInput).toHaveValue('');
    expect(payDesktop()).toBeEnabled();
    expect(hint()).toBe('Ready — your UPI app is selected.');

    // Typing the demo failure ID deselects the app (still a "valid" format, so Pay enables).
    await user.click(screen.getByRole('button', { name: 'fail@upi' }));
    expect(gpay).toHaveAttribute('aria-pressed', 'false');
    expect(upiInput).toHaveValue('fail@upi');
    expect(payDesktop()).toBeEnabled();

    // Pay → processing overlay that blocks every control.
    await user.click(payDesktop());
    const overlay = screen.getByRole('alertdialog', { name: 'Processing your payment…' });
    expect(textOf(overlay)).toContain('Confirming ₹698 via UPI · fail@upi.');
    expect(payDesktop()).toBeDisabled();
    expect(payMobile()).toBeDisabled();
    expect(screen.getByRole('tab', { name: /^UPI/ })).toBeDisabled();
    expect(upiInput).toBeDisabled();
    expect(document.querySelector('.mobile-paybar__hint')).toHaveTextContent(
      'Please wait — do not close this page.',
    );

    // Mock failure modal.
    expect(
      await screen.findByRole('heading', { name: "Your payment didn't go through." }, FAILURE_WAIT),
    ).toBeInTheDocument();
    let failure = screen.getByRole('dialog', { name: "Your payment didn't go through." });
    expect(within(failure).getByRole('alert')).toHaveTextContent(
      /Your bank declined this UPI ID \(mock failure\)\. No money was deducted\./,
    );
    expect(textOf(failure.querySelector('.failure-meta'))).toContain('₹698');
    expect(textOf(failure.querySelector('.failure-meta'))).toContain('UPI · fail@upi');
    expect(readStore().items).toEqual([
      { productId: 'dhoop-chhaon-candle', variantId: 'wild-fig', quantity: 1 },
    ]);
    expect(readStore().lastOrder).toBeNull();

    // Retry → processes again and fails again (fail@upi always declines).
    await user.click(within(failure).getByRole('button', { name: /Retry payment/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(
      await screen.findByRole('alertdialog', { name: 'Processing your payment…' }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: "Your payment didn't go through." }, FAILURE_WAIT),
    ).toBeInTheDocument();
    failure = screen.getByRole('dialog', { name: "Your payment didn't go through." });

    // Change payment method → modal closes, the failing ID is cleared, Pay is disabled, focus returns to tabs.
    await user.click(within(failure).getByRole('button', { name: 'Change payment method' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(upiInput).toHaveValue('');
    expect(payDesktop()).toBeDisabled();
    expect(readStore().lastOrder).toBeNull();
    await waitFor(() => expect(document.getElementById('pay-tab-upi')).toHaveFocus());

    // Pick PhonePe and pay → processing → success page.
    await user.click(screen.getByRole('button', { name: 'PhonePe' }));
    expect(payDesktop()).toBeEnabled();
    await user.click(payDesktop());
    expect(
      screen.getByRole('alertdialog', { name: 'Processing your payment…' }),
    ).toBeInTheDocument();

    const orderIdNode = await screen.findByTestId('order-id', {}, SUCCESS_WAIT);
    const orderId = orderIdNode.textContent ?? '';
    expect(window.location.pathname).toBe('/success');
    expect(orderId).toMatch(/^NIMBU-[A-HJ-NP-Z2-9]{6}$/);

    // Success screen: clear confirmation, order ID, amount, payment, date & time.
    expect(
      screen.getByRole('heading', { level: 1, name: "It's on its way, Aarav!" }),
    ).toBeInTheDocument();
    expect(metaText()).toContain(orderId);
    expect(metaText()).toContain('₹698');
    expect(metaText()).toContain('UPI · PhonePe');
    expect(metaText()).toMatch(/\d{2} [A-Z][a-z]{2} \d{4} · \d{1,2}:\d{2}\s?(am|pm)/);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('alertdialog')).toBeNull();

    // Items summary + price breakdown.
    expect(screen.getByRole('heading', { name: '1 item, packed with care' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Dhoop Chhaon Candle' })).toBeInTheDocument();
    expect(screen.getByText('Wild Fig')).toBeInTheDocument();
    const successAside = screen.getByRole('complementary');
    const successCard = successAside.previousElementSibling as HTMLElement;
    expect(breakdown(successCard, 'Total MRP')).toBe('₹899');
    expect(breakdown(successCard, 'Product discount')).toBe('− ₹250');
    expect(breakdown(successCard, 'Coupon discount')).toBe('');
    expect(breakdown(successCard, 'Delivery fee')).toBe('₹49');
    expect(breakdown(successCard, 'Amount paid')).toBe('₹698');

    // Estimated delivery, address and CTA.
    const tomorrow = getDeliveryDateOptions()[0];
    expect(
      screen.getByRole('heading', { name: formatDeliveryDate(tomorrow.date) }),
    ).toBeInTheDocument();
    expect(textOf(successAside)).toContain('12 PM – 4 PM');
    expect(textOf(successAside)).toContain('Bandra West');
    expect(textOf(successAside)).toContain('Phone: +91 98765 43210');
    expect(screen.getByRole('link', { name: /Continue shopping/ })).toHaveAttribute('href', '/');

    // Bag is cleared, order and safe payment memory persisted.
    expect(
      screen.getByRole('link', { name: 'Open bag, 0 items' }),
    ).toBeInTheDocument();
    const store = readStore();
    expect(store.items).toEqual([]);
    expect(store.couponCode).toBeNull();
    expect(store.lastPayment).toEqual({ method: 'upi', upiApp: 'phonepe' });
    expect(store.lastOrder).toMatchObject({
      id: orderId,
      amountPaid: 698,
      totalMrp: 899,
      productDiscount: 250,
      couponDiscount: 0,
      deliveryFee: 49,
      paymentMethod: 'upi',
      paymentLabel: 'UPI · PhonePe',
      totalItems: 1,
    });

    // Continue shopping → back on the listing, bag still empty.
    await user.click(screen.getByRole('link', { name: /Continue shopping/ }));
    expect(window.location.pathname).toBe('/');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Good things. Tangy prices.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open bag, 0 items' })).toBeInTheDocument();
  });

  it('supports saved demo cards and manual card entry with network detection, inline errors and no stored card data', async () => {
    seedStore({ items: [candle()] });
    const { user } = renderApp('/checkout');

    await user.click(screen.getByRole('tab', { name: /^Card/ }));
    const pay = screen.getByTestId('pay-button-desktop');
    expect(pay).toBeDisabled();

    // Saved masked demo cards.
    const savedGroup = screen.getByRole('group', { name: /Saved cards/ });
    const savedCards = within(savedGroup).getAllByRole('button');
    expect(savedCards).toHaveLength(3);
    expect(savedCards[0]).toHaveTextContent('HDFC Bank Visa');
    expect(savedCards[0]).toHaveTextContent('•••• •••• •••• 4242');
    expect(savedCards[1]).toHaveTextContent('ICICI Bank Mastercard');
    expect(savedCards[1]).toHaveTextContent('•••• •••• •••• 4444');
    expect(savedCards[2]).toHaveTextContent('SBI RuPay');
    expect(savedCards[2]).toHaveTextContent('•••• •••• •••• 0002');
    // Only masked numbers are rendered before a demo card is chosen.
    expect(document.body.textContent).not.toContain('4242 4242 4242 4242');

    const number = screen.getByLabelText('Card number');
    const expiry = screen.getByLabelText('Expiry date');
    const cvv = screen.getByLabelText('CVV');
    const name = screen.getByLabelText('Name on card');

    // Picking a saved demo card fills the form and enables Pay.
    await user.click(savedCards[0]);
    expect(savedCards[0]).toHaveAttribute('aria-pressed', 'true');
    expect(number).toHaveValue('4242 4242 4242 4242');
    expect(expiry).toHaveValue('12/34');
    expect(cvv).toHaveValue('123');
    expect(name).toHaveValue('AARAV SHARMA');
    expect(screen.getByText('Detected Visa')).toBeInTheDocument();
    expect(pay).toBeEnabled();

    // Typing by hand: digits grouped in fours, network detected live, saved-card selection dropped.
    await user.clear(number);
    await user.type(number, '5555555555554444');
    expect(number).toHaveValue('5555 5555 5555 4444');
    expect(screen.getByText('Detected Mastercard')).toBeInTheDocument();
    expect(savedCards[0]).toHaveAttribute('aria-pressed', 'false');
    expect(pay).toBeEnabled(); // other fields still hold valid demo values

    await user.clear(number);
    await user.type(number, '6070000000000002');
    expect(number).toHaveValue('6070 0000 0000 0002');
    expect(screen.getByText('Detected RuPay')).toBeInTheDocument();

    // Ruin every field and blur → inline errors + Pay disabled.
    await user.clear(number);
    await user.type(number, '4242424242424241');
    await user.tab();
    expect(screen.getByText("This card number doesn't look right. Please check the digits.")).toBeInTheDocument();
    await user.clear(expiry);
    await user.type(expiry, '13/30');
    await user.tab();
    expect(screen.getByText("That month doesn't exist. Use 01 to 12.")).toBeInTheDocument();
    await user.clear(cvv);
    await user.type(cvv, '12');
    await user.tab();
    expect(
      screen.getByText('CVV is the 3-digit code on the back of your card.'),
    ).toBeInTheDocument();
    await user.clear(name);
    await user.tab();
    expect(screen.getByText('Enter the name on your card.')).toBeInTheDocument();
    expect(pay).toBeDisabled();
    expect(hint()).toBe('Fill in your card details to enable payment.');

    // Fix everything with a manually typed Mastercard.
    await user.clear(number);
    await user.type(number, '5555555555554444');
    await user.clear(expiry);
    await user.type(expiry, '0933');
    expect(expiry).toHaveValue('09/33');
    await user.clear(cvv);
    await user.type(cvv, '737');
    await user.type(name, 'Aarav Sharma');
    expect(name).toHaveValue('AARAV SHARMA');
    expect(screen.getByText('Detected Mastercard')).toBeInTheDocument();
    expect(screen.queryByText("This card number doesn't look right. Please check the digits.")).toBeNull();
    expect(screen.queryByText("That month doesn't exist. Use 01 to 12.")).toBeNull();
    expect(screen.queryByText('CVV is the 3-digit code on the back of your card.')).toBeNull();
    expect(screen.queryByText('Enter the name on your card.')).toBeNull();
    expect(pay).toBeEnabled();

    // CVV visibility toggle is keyboard-labelled.
    await user.click(screen.getByRole('button', { name: 'Show CVV' }));
    expect(cvv).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: 'Hide CVV' }));
    expect(cvv).toHaveAttribute('type', 'password');

    await user.click(pay);
    const orderId = (await screen.findByTestId('order-id', {}, SUCCESS_WAIT)).textContent;
    expect(metaText()).toContain('Mastercard · •••• 4444');
    expect(metaText()).toContain('₹698');

    // Order persisted, but the card number, expiry, CVV and name are not stored anywhere.
    const store = readStore();
    expect(store.lastPayment).toEqual({ method: 'card' });
    expect(store.lastOrder).toMatchObject({
      id: orderId,
      paymentMethod: 'card',
      paymentLabel: 'Mastercard · •••• 4444',
      amountPaid: 698,
    });
    const persisted = JSON.stringify(store);
    expect(persisted).not.toContain('5555 5555 5555 4444');
    expect(persisted).not.toContain('5555555555554444');
    expect(persisted).not.toContain('AARAV SHARMA');
    expect(persisted).not.toMatch(/cvv|cardNumber|cardExpiry/i);
    expect(Object.keys(store.lastOrder as object)).not.toContain('card');

    // The success page never echoes full card details either.
    expect(document.body.textContent).not.toContain('5555 5555 5555 4444');
  });

  it('supports Net Banking quick picks and the full bank list, and places a Cash on Delivery order under ₹5,000', async () => {
    seedStore({ items: [candle()] });
    const { user } = renderApp('/checkout');
    const pay = screen.getByTestId('pay-button-desktop');

    await user.click(screen.getByRole('tab', { name: /^Net Banking/ }));
    expect(pay).toBeDisabled();

    const bankPicks = within(screen.getByRole('group', { name: 'Popular banks' })).getAllByRole('button');
    expect(bankPicks.map((bank) => textOf(bank.querySelector('.bank-pick__name')))).toEqual([
      'HDFC Bank',
      'ICICI Bank',
      'State Bank of India',
      'Axis Bank',
    ]);

    await user.click(bankPicks[0]);
    expect(bankPicks[0]).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/HDFC Bank selected\./)).toBeInTheDocument();
    expect(pay).toBeEnabled();

    // Full bank list: selecting a bank from the dropdown keeps everything in sync.
    const bankSelect = screen.getByLabelText('All banks');
    expect(within(bankSelect).getAllByRole('option').length).toBeGreaterThanOrEqual(12);
    await user.selectOptions(bankSelect, 'kotak');
    expect(screen.getByText(/Kotak Mahindra Bank selected\./)).toBeInTheDocument();
    expect(bankPicks[0]).toHaveAttribute('aria-pressed', 'false');
    expect(bankPicks.some((bank) => bank.getAttribute('aria-pressed') === 'true')).toBe(false);
    await user.selectOptions(bankSelect, '');
    expect(pay).toBeDisabled();
    expect(screen.getByText(/Pick a bank to continue\./)).toBeInTheDocument();
    await user.selectOptions(bankSelect, 'sbi');
    expect(pay).toBeEnabled();
    expect(hint()).toBe('Choose your bank to enable payment.');

    // Cash on Delivery: available because ₹698 < ₹5,000.
    const codTab = screen.getByRole('tab', { name: /^Cash on Delivery/ });
    await user.click(codTab);
    expect(codTab).toHaveAttribute('aria-selected', 'true');
    expect(pay).toHaveTextContent('Place COD order · ₹698');
    expect(screen.getByTestId('pay-button')).toHaveTextContent('Place COD order · ₹698');
    expect(screen.getByRole('heading', { name: 'Pay ₹698 when it arrives.' })).toBeInTheDocument();
    expect(hint()).toBe('Pay in cash when your order arrives.');
    expect(pay).toBeEnabled();

    await user.click(pay);
    const orderId = (await screen.findByTestId('order-id', {}, SUCCESS_WAIT)).textContent;
    expect(orderId).toMatch(/^NIMBU-/);
    expect(metaText()).toContain('₹698');
    expect(metaText()).toContain('Cash on Delivery');
    const store = readStore();
    expect(store.lastPayment).toEqual({ method: 'cod' });
    expect(store.lastOrder).toMatchObject({
      id: orderId,
      paymentMethod: 'cod',
      paymentLabel: 'Cash on Delivery',
      amountPaid: 698,
    });
  });

  it('blocks Cash on Delivery from ₹5,000 and re-enables it when a coupon brings the payable amount under ₹5,000', async () => {
    // ₹3,198 + ₹1,798 + ₹199 = ₹5,195 → too big for COD.
    const bigBag = [chaiSet4(2), planter(2), stickyNotes()];
    seedStore({ items: bigBag });
    const first = renderApp('/checkout');

    expect(screen.getByTestId('pay-button-desktop')).toHaveTextContent('Pay ₹5,195');
    expect(screen.getByTestId('pay-button')).toHaveTextContent('Pay ₹5,195');
    const codTab = () => screen.getByRole('tab', { name: /^Cash on Delivery/ });
    expect(codTab()).toBeDisabled();
    expect(codTab()).toHaveTextContent('Unavailable at this total');
    expect(textOf(document.querySelector('.checkout-cod-note'))).toBe(
      'Cash on Delivery is unavailable on this order (limit ₹5,000).',
    );
    const aside = screen.getByRole('complementary', { name: 'Order summary' });
    expect(breakdown(aside, 'Product discount')).toBe('− ₹2,080');
    expect(breakdown(aside, 'Delivery fee')).toContain('FREE');
    expect(breakdown(aside, 'Amount payable')).toBe('₹5,195');
    first.unmount();

    // Same bag with HOME20: 20% of ₹5,195 = ₹1,039 → capped at ₹500 → ₹4,695 payable.
    seedStore({ items: bigBag, couponCode: 'HOME20' });
    const second = renderApp('/checkout');
    const aside2 = screen.getByRole('complementary', { name: 'Order summary' });
    expect(breakdown(aside2, 'Coupon discount (HOME20)')).toBe('− ₹500');
    expect(breakdown(aside2, 'Amount payable')).toBe('₹4,695');
    expect(textOf(aside2.querySelector('.applied-coupon'))).toContain('HOME20 applied');
    expect(screen.getByTestId('pay-button-desktop')).toHaveTextContent('Pay ₹4,695');
    expect(textOf(document.querySelector('.checkout-cod-note'))).toBe(
      'Cash on Delivery is available on this order.',
    );
    expect(codTab()).toBeEnabled();

    await second.user.click(codTab());
    expect(codTab()).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('pay-button-desktop')).toHaveTextContent('Place COD order · ₹4,695');
    expect(screen.getByTestId('pay-button-desktop')).toBeEnabled();
    expect(screen.getByRole('heading', { name: 'Pay ₹4,695 when it arrives.' })).toBeInTheDocument();
    await second.user.click(screen.getByTestId('pay-button-desktop'));
    expect(await screen.findByTestId('order-id', {}, SUCCESS_WAIT)).toHaveTextContent(/^NIMBU-/);
    expect(metaText()).toContain('Cash on Delivery');
    expect(metaText()).toContain('₹4,695');
    expect(readStore().lastOrder).toMatchObject({
      paymentMethod: 'cod',
      amountPaid: 4695,
      couponCode: 'HOME20',
      couponDiscount: 500,
    });
    second.unmount();

    // A remembered COD preference is ignored when the new bag is over the limit.
    seedStore({ items: bigBag, lastPayment: { method: 'cod' } });
    renderApp('/checkout');
    expect(screen.getByRole('tab', { name: /^UPI/ })).toHaveAttribute('aria-selected', 'true');
    expect(codTab()).toBeDisabled();
    expect(screen.getByTestId('pay-button-desktop')).toBeDisabled();
  });

  it('remembers the last used payment method and restores only safe, still-valid choices', () => {
    seedStore({ items: [candle()], lastPayment: { method: 'netbanking', bankId: 'sbi' } });
    const first = renderApp('/checkout');
    expect(screen.getByRole('tab', { name: /^Net Banking/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByLabelText('All banks')).toHaveValue('sbi');
    expect(screen.getByText(/State Bank of India selected\./)).toBeInTheDocument();
    expect(screen.getByTestId('pay-button-desktop')).toBeEnabled();
    first.unmount();

    seedStore({ items: [candle()], lastPayment: { method: 'upi', upiApp: 'phonepe' } });
    const second = renderApp('/checkout');
    expect(screen.getByRole('tab', { name: /^UPI/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('button', { name: 'PhonePe' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('UPI ID')).toHaveValue('');
    expect(screen.getByTestId('pay-button-desktop')).toBeEnabled();
    second.unmount();

    // A remembered "card" method never restores card details, so Pay stays disabled until re-entered.
    seedStore({ items: [candle()], lastPayment: { method: 'card' } });
    renderApp('/checkout');
    expect(screen.getByRole('tab', { name: /^Card/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByLabelText('Card number')).toHaveValue('');
    expect(screen.getByLabelText('CVV')).toHaveValue('');
    expect(screen.getByTestId('pay-button-desktop')).toBeDisabled();
  });
});

const sampleOrder: Order = {
  id: 'NIMBU-TEST01',
  createdAt: new Date(2026, 11, 20, 10, 45, 0).toISOString(),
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
  address: DEFAULT_ADDRESSES[0],
  deliverySlot: { date: '2026-12-22', slotId: 'afternoon', slotLabel: '12 PM – 4 PM' },
};

describe('Success screen — standalone', () => {
  it('shows a friendly fallback when there is no recent order', () => {
    renderApp('/success');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Nothing to show here yet.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Start shopping/ })).toHaveAttribute(
      'href',
      '/#catalogue',
    );
    expect(screen.queryByTestId('order-id')).toBeNull();
  });

  it('renders a saved order with coupon, delivery estimate and address, and supports receipt download + share', async () => {
    seedStore({ lastOrder: sampleOrder });
    const { user } = renderApp('/success');

    expect(screen.getByTestId('order-id')).toHaveTextContent('NIMBU-TEST01');
    const meta = document.querySelector('.success-meta') as HTMLElement;
    expect(within(meta).getByText('NIMBU-TEST01')).toBeInTheDocument();
    expect(within(meta).getByText('₹2,497')).toBeInTheDocument();
    expect(within(meta).getByText('UPI · Google Pay')).toBeInTheDocument();
    expect(within(meta).getByText(/20 Dec 2026/)).toBeInTheDocument();

    // Items summary.
    expect(screen.getByRole('heading', { name: '3 items, packed with care' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Dhoop Chhaon Candle' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Sardi Special Knit Throw' })).toBeInTheDocument();
    expect(screen.getByLabelText('Quantity 2')).toHaveTextContent('×2');
    expect(screen.getByText('₹1,298')).toBeInTheDocument();
    expect(screen.getByText('₹1,499')).toBeInTheDocument();

    // Breakdown with coupon.
    const card = document.querySelector('.success-card') as HTMLElement;
    expect(breakdown(card, 'Total MRP')).toBe('₹3,797');
    expect(breakdown(card, 'Product discount')).toBe('− ₹1,000');
    expect(breakdown(card, 'Coupon discount (BIGSIP)')).toBe('− ₹300');
    expect(breakdown(card, 'Delivery fee')).toContain('FREE');
    expect(breakdown(card, 'Amount paid')).toBe('₹2,497');
    expect(textOf(card.querySelector('.savings-highlight'))).toBe(
      'You saved ₹1,300 on this order',
    );
    expect(textOf(card.querySelector('.success-coupon-used'))).toBe(
      'Coupon BIGSIP was applied to this order.',
    );

    // Estimated delivery + address.
    expect(screen.getByRole('heading', { name: 'Tuesday, 22 Dec 2026' })).toBeInTheDocument();
    expect(screen.getByText('12 PM – 4 PM')).toBeInTheDocument();
    const side = document.querySelector('.success-side') as HTMLElement;
    expect(textOf(side)).toContain('Delivering to Home');
    expect(textOf(side)).toContain('402, Sea Breeze Apartments, 14th Road, Bandra West');
    expect(textOf(side)).toContain('Mumbai, Maharashtra — 400050');
    expect(textOf(side)).toContain('Phone: +91 98765 43210');

    // Download receipt → a text file named after the order.
    let clickedAnchor: HTMLAnchorElement | null = null;
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        clickedAnchor = this;
      });
    await user.click(screen.getByRole('button', { name: /Download receipt/ }));
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(clickedAnchor).not.toBeNull();
    expect(clickedAnchor!.download).toBe('nimbu-receipt-NIMBU-TEST01.txt');
    expect(clickedAnchor!.href).toBe('blob:nimbu-mock');

    // Share order → clipboard fallback (navigator.share is unavailable in jsdom).
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    await user.click(screen.getByRole('button', { name: /Share order/ }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(buildShareText(sampleOrder)));
    expect(screen.getByRole('button', { name: /Shared!/ })).toBeInTheDocument();
    expect(toastText()).toContain('Order summary copied — paste it anywhere to share.');

    // Continue shopping goes back to the listing.
    expect(screen.getByRole('link', { name: /Continue shopping/ })).toHaveAttribute('href', '/');
  });

  it('shows the stored order on the success route even though the bag is already empty', () => {
    // Refreshing /success after payment must not fall back to the "no order" screen.
    seedStore({ items: [], lastOrder: sampleOrder });
    renderApp('/success');
    expect(screen.getByTestId('order-id')).toHaveTextContent('NIMBU-TEST01');
    expect(screen.queryByRole('heading', { name: 'Nothing to show here yet.' })).toBeNull();
  });
});
