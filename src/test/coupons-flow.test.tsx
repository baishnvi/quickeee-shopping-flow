import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  breakdown,
  chaiSet2,
  readStore,
  renderApp,
  seedStore,
  textOf,
  toastText,
} from './utils';

function cardByCode(container: HTMLElement, code: string): HTMLElement {
  const card = Array.from(container.querySelectorAll<HTMLElement>('.coupon-card')).find(
    (entry) => textOf(entry.querySelector('.coupon-code')) === code,
  );
  if (!card) throw new Error(`Coupon card ${code} not found`);
  return card;
}

const codesOf = (container: HTMLElement, selector: string) =>
  Array.from(container.querySelectorAll(`${selector} .coupon-code`)).map(textOf);

const LOAD_BAG = { timeout: 3000 };

describe('Coupons screen', () => {
  it('splits offers into Available and Unavailable with discount, minimum, expiry and unlock reasons', () => {
    seedStore({ items: [chaiSet2()] }); // subtotal ₹1,099
    const { container } = renderApp('/coupons');

    expect(textOf(screen.getByRole('heading', { name: /Available for your bag/ }))).toBe(
      'Available for your bag 3',
    );
    expect(textOf(screen.getByRole('heading', { name: /Not quite yet/ }))).toBe('Not quite yet 4');
    expect(codesOf(container, '.coupon-card.is-available')).toEqual([
      'TANGY200',
      'NIMBU10',
      'WEEKEND100',
    ]);
    expect(codesOf(container, '.coupon-card.is-unavailable')).toEqual([
      'BIGSIP',
      'HOME20',
      'LOYALTY250',
      'SORRY50',
    ]);

    // Best offer: flat ₹200 off, sorted first, only one best badge.
    const tangy = cardByCode(container, 'TANGY200');
    expect(tangy).toHaveClass('is-best');
    expect(container.querySelectorAll('.best-badge')).toHaveLength(1);
    expect(within(tangy).getByText('Best offer')).toBeInTheDocument();
    expect(within(tangy).getByRole('button', { name: 'Apply & save ₹200' })).toBeEnabled();
    expect(textOf(tangy.querySelector('.coupon-meta'))).toContain('Min. order ₹999');
    expect(textOf(tangy.querySelector('.coupon-meta'))).toContain('Valid till 31 Mar 2028');
    expect(textOf(tangy.querySelector('.coupon-title'))).toBe('Tangy ₹200 off');
    expect(textOf(tangy.querySelector('.coupon-desc'))).toContain('Flat ₹200 off when your bag crosses ₹999.');
    expect(textOf(tangy.querySelector('.coupon-best-note'))).toBe(
      'Saves the most on your bag right now.',
    );

    // Percentage offer: 10% of ₹1,099 = ₹109.9 → ₹110 (under the ₹150 cap).
    const nimbu = cardByCode(container, 'NIMBU10');
    expect(within(nimbu).getByRole('button', { name: 'Apply & save ₹110' })).toBeEnabled();
    expect(textOf(nimbu.querySelector('.coupon-meta'))).toContain('Min. order ₹499');
    expect(textOf(nimbu.querySelector('.coupon-meta'))).toContain('Valid till 31 Dec 2028');
    expect(textOf(nimbu.querySelector('.coupon-stub__value'))).toBe('10%');
    expect(textOf(nimbu.querySelector('.coupon-stub__sub'))).toBe('up to ₹150');

    // Locked offers explain exactly how much more is needed.
    const bigsip = cardByCode(container, 'BIGSIP');
    expect(bigsip).toHaveClass('is-unavailable');
    expect(within(bigsip).queryByRole('button', { name: /Apply/ })).toBeNull();
    expect(within(bigsip).getByText('Locked')).toBeInTheDocument();
    expect(within(bigsip).getByText('Add ₹400 more to unlock')).toBeInTheDocument();
    expect(within(bigsip).getByText('Not eligible yet')).toHaveAttribute('aria-disabled', 'true');
    expect(textOf(cardByCode(container, 'HOME20').querySelector('.coupon-reason'))).toBe(
      'Add ₹1,400 more to unlock',
    );
    expect(textOf(cardByCode(container, 'LOYALTY250').querySelector('.coupon-reason'))).toBe(
      'Add ₹900 more to unlock',
    );

    // Expired offer.
    const sorry = cardByCode(container, 'SORRY50');
    expect(textOf(sorry.querySelector('.unavailable-badge'))).toBe('Expired');
    expect(textOf(sorry.querySelector('.coupon-reason'))).toBe('Expired on 31 Dec 2025');
    expect(textOf(sorry.querySelector('.coupon-meta'))).toContain('Expired 31 Dec 2025');
    expect(within(sorry).getByText('Offer expired')).toBeInTheDocument();
    expect(within(sorry).queryByRole('button', { name: /Apply/ })).toBeNull();

    // Every coupon shows code, title, description, min order and expiry.
    const cards = Array.from(container.querySelectorAll<HTMLElement>('.coupon-card'));
    expect(cards).toHaveLength(7);
    for (const card of cards) {
      expect(textOf(card.querySelector('.coupon-code'))).toMatch(/^[A-Z0-9]+$/);
      expect(textOf(card.querySelector('.coupon-title')).length).toBeGreaterThan(3);
      expect(textOf(card.querySelector('.coupon-desc')).length).toBeGreaterThan(20);
      expect(textOf(card.querySelector('.coupon-meta'))).toMatch(/Min\. order ₹[\d,]+/);
      // en-IN short months are mostly 3 letters, but September is "Sept".
      expect(textOf(card.querySelector('.coupon-meta'))).toMatch(
        /(Valid till|Expired) \d{2} [A-Z][a-z]{2,3} \d{4}/,
      );
    }

    // Sidebar mirrors the bag.
    const aside = screen.getByRole('complementary', { name: 'Bag summary' });
    expect(breakdown(aside, 'Bag total')).toBe('₹1,099');
    expect(breakdown(aside, 'Coupon')).toBe('—');
    expect(breakdown(aside, 'Delivery')).toBe('FREE');
    expect(breakdown(aside, 'To pay')).toBe('₹1,099');
    expect(toastText()).toBe('');
  });

  it('applies a coupon, returns to the bag with updated totals, and replaces it when another is picked', async () => {
    seedStore({ items: [chaiSet2()] });
    const { user, container } = renderApp('/coupons');

    await user.click(
      within(cardByCode(container, 'TANGY200')).getByRole('button', { name: 'Apply & save ₹200' }),
    );

    // While "applying", the pressed button spins and the others are locked.
    expect(
      within(cardByCode(container, 'TANGY200')).getByRole('button', { name: /Applying…/ }),
    ).toBeDisabled();
    expect(
      within(cardByCode(container, 'NIMBU10')).getByRole('button', { name: 'Apply & save ₹110' }),
    ).toBeDisabled();

    // Returns to the bag automatically.
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Almost yours.' }, LOAD_BAG),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe('/bag');
    expect(toastText()).toContain('Coupon TANGY200 applied — you saved ₹200!');

    const aside = screen.getByRole('complementary', { name: 'Order summary' });
    expect(textOf(aside.querySelector('.applied-coupon'))).toContain('TANGY200 applied');
    expect(textOf(aside.querySelector('.applied-coupon'))).toContain('You saved ₹200');
    expect(breakdown(aside, 'Total MRP')).toBe('₹1,499');
    expect(breakdown(aside, 'Product discount')).toBe('− ₹400');
    expect(breakdown(aside, 'Coupon discount (TANGY200)')).toBe('− ₹200');
    // ₹1,099 − ₹200 = ₹899 → below ₹999, so ₹49 delivery applies.
    expect(breakdown(aside, 'Delivery fee')).toBe('₹49');
    expect(breakdown(aside, 'Amount payable')).toBe('₹948');
    expect(textOf(aside.querySelector('.delivery-meter p'))).toBe('Add ₹100 more for free delivery');
    expect(textOf(aside.querySelector('.savings-highlight'))).toBe("You're saving ₹600 on this order");
    expect(readStore().couponCode).toBe('TANGY200');

    // Back to coupons: TANGY200 is marked applied, the others can still be chosen.
    await user.click(screen.getByRole('link', { name: 'View all coupons' }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'A little less on your bag.' }),
    ).toBeInTheDocument();
    const tangyApplied = cardByCode(container, 'TANGY200');
    expect(tangyApplied).toHaveClass('is-applied');
    expect(within(tangyApplied).getByText('Applied', { selector: '.applied-badge' })).toBeInTheDocument();
    expect(textOf(tangyApplied.querySelector('.coupon-best-note'))).toBe(
      "You're saving ₹200 with this coupon.",
    );
    expect(within(tangyApplied).queryByRole('button', { name: /Apply/ })).toBeNull();
    expect(
      within(cardByCode(container, 'NIMBU10')).getByRole('button', { name: 'Apply & save ₹110' }),
    ).toBeEnabled();

    // Choose NIMBU10 instead → it replaces TANGY200 (one coupon at a time).
    await user.click(
      within(cardByCode(container, 'NIMBU10')).getByRole('button', { name: 'Apply & save ₹110' }),
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Almost yours.' }, LOAD_BAG),
    ).toBeInTheDocument();
    expect(toastText()).toContain('Coupon NIMBU10 applied — you saved ₹110!');

    const aside2 = screen.getByRole('complementary', { name: 'Order summary' });
    expect(textOf(aside2.querySelector('.applied-coupon'))).toContain('NIMBU10 applied');
    expect(textOf(aside2.querySelector('.applied-coupon'))).not.toContain('TANGY200');
    expect(breakdown(aside2, 'Coupon discount (NIMBU10)')).toBe('− ₹110');
    expect(breakdown(aside2, 'Coupon discount (TANGY200)')).toBe('');
    // ₹1,099 − ₹110 = ₹989 → below ₹999, so ₹49 delivery applies (and the nudge is ₹10).
    expect(breakdown(aside2, 'Delivery fee')).toBe('₹49');
    expect(breakdown(aside2, 'Amount payable')).toBe('₹1,038');
    expect(textOf(aside2.querySelector('.delivery-meter p'))).toBe('Add ₹10 more for free delivery');
    expect(readStore().couponCode).toBe('NIMBU10');
  });

  it('validates manually typed codes with clear, recoverable errors, applies a valid code and handles a repeat', async () => {
    seedStore({ items: [chaiSet2()] }); // subtotal ₹1,099
    const { user } = renderApp('/coupons');
    const input = screen.getByLabelText('Coupon code');
    // Scope to the manual-entry form: coupon cards also show "Applying…" while a code is processed.
    const submit = () =>
      within(document.querySelector('.coupon-entry__form') as HTMLElement).getByRole('button');

    // Empty submit.
    await user.click(submit());
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a coupon code first.');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveFocus();

    // Unknown code → specific message; typing clears the error immediately.
    await user.type(input, 'save50');
    expect(input).toHaveValue('SAVE50'); // upper-cased and stripped while typing
    expect(screen.queryByRole('alert')).toBeNull();
    expect(input).toHaveAttribute('aria-invalid', 'false');
    await user.click(submit());
    expect(screen.getByRole('alert')).toHaveTextContent(
      "“SAVE50” isn't a valid coupon code. Check the spelling and try again.",
    );
    expect(window.location.pathname).toBe('/coupons');

    // Known codes explain why they can't be used yet.
    await user.clear(input);
    await user.type(input, 'home20');
    await user.click(submit());
    expect(screen.getByRole('alert')).toHaveTextContent('Add ₹1,400 more to unlock');

    await user.clear(input);
    await user.type(input, 'sorry50');
    await user.click(submit());
    expect(screen.getByRole('alert')).toHaveTextContent('Expired on 31 Dec 2025');

    // Punctuation and spaces are stripped, lowercase is normalized.
    await user.clear(input);
    await user.type(input, ' tangy-200 ');
    expect(input).toHaveValue('TANGY200');
    await user.click(submit());
    expect(submit()).toBeDisabled();
    expect(submit()).toHaveTextContent('Applying…');

    // Valid code applies and returns to the bag with updated totals.
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Almost yours.' }, LOAD_BAG),
    ).toBeInTheDocument();
    expect(toastText()).toContain('Coupon TANGY200 applied — you saved ₹200!');
    const aside = screen.getByRole('complementary', { name: 'Order summary' });
    expect(textOf(aside.querySelector('.applied-coupon'))).toContain('TANGY200 applied');
    expect(breakdown(aside, 'Coupon discount (TANGY200)')).toBe('− ₹200');
    expect(breakdown(aside, 'Amount payable')).toBe('₹948');

    // Re-entering the already applied code just tells the shopper and returns to the bag.
    await user.click(screen.getByRole('link', { name: 'View all coupons' }));
    const inputAgain = screen.getByLabelText('Coupon code');
    await user.type(inputAgain, 'tangy200');
    await user.click(screen.getByRole('button', { name: 'Apply code' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Almost yours.' }, LOAD_BAG),
    ).toBeInTheDocument();
    expect(toastText()).toContain('TANGY200 is already applied to your bag.');
    expect(readStore().couponCode).toBe('TANGY200');
  });

  it('handles an empty bag: notice, zero unlocked offers, next-unlock hint, copy code and expandable terms', async () => {
    seedStore({});
    const { user, container } = renderApp('/coupons');

    expect(textOf(container.querySelector('.notice-banner'))).toContain(
      'Your bag is empty right now.',
    );
    expect(textOf(screen.getByRole('heading', { name: /Available for your bag/ }))).toBe(
      'Available for your bag 0',
    );
    expect(textOf(screen.getByRole('heading', { name: /Not quite yet/ }))).toBe('Not quite yet 7');
    expect(container.querySelectorAll('.coupon-card.is-available')).toHaveLength(0);
    expect(container.querySelectorAll('.coupon-card.is-unavailable')).toHaveLength(7);
    expect(textOf(container.querySelector('.coupon-none'))).toContain('No offers unlocked yet.');
    expect(textOf(container.querySelector('.coupon-none'))).toContain(
      'Add ₹499 more to your bag to unlock your first offer.',
    );
    expect(within(container.querySelector('.coupon-none') as HTMLElement).getByRole('link')).toHaveAttribute(
      'href',
      '/#catalogue',
    );

    const aside = screen.getByRole('complementary', { name: 'Bag summary' });
    expect(breakdown(aside, 'Bag total')).toBe('₹0');
    expect(breakdown(aside, 'Coupon')).toBe('—');
    expect(breakdown(aside, 'Delivery')).toBe('—');
    expect(breakdown(aside, 'To pay')).toBe('₹0');

    // Manual entry against an empty bag explains the shortfall.
    await user.type(screen.getByLabelText('Coupon code'), 'nimbu10');
    await user.click(screen.getByRole('button', { name: 'Apply code' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Add ₹499 more to unlock');

    // Expandable terms & conditions.
    const nimbu = cardByCode(container, 'NIMBU10');
    const termsToggle = within(nimbu).getByRole('button', { name: /Terms & conditions/ });
    const terms = nimbu.querySelector('#terms-NIMBU10') as HTMLElement;
    expect(termsToggle).toHaveAttribute('aria-expanded', 'false');
    expect(terms).toHaveAttribute('hidden');
    await user.click(termsToggle);
    expect(termsToggle).toHaveAttribute('aria-expanded', 'true');
    expect(terms).not.toHaveAttribute('hidden');
    expect(textOf(terms)).toContain('Valid on orders of ₹499 and above after product discounts.');
    expect(textOf(terms)).toContain('Maximum discount of ₹150.');
    expect(textOf(terms)).toContain('Cannot be combined with any other coupon.');
    await user.click(termsToggle);
    expect(termsToggle).toHaveAttribute('aria-expanded', 'false');
    expect(terms).toHaveAttribute('hidden');

    // Copy code → clipboard + toast + temporary "Copied!" state.
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    await user.click(within(nimbu).getByRole('button', { name: 'Copy coupon code NIMBU10' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('NIMBU10'));
    expect(toastText()).toContain('Coupon code NIMBU10 copied.');
    expect(
      within(nimbu).getByRole('button', { name: 'Coupon code NIMBU10 copied' }),
    ).toHaveTextContent('Copied!');
  });
});
