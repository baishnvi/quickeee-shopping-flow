import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  breakdown,
  candle,
  chaiSet2,
  readStore,
  renderApp,
  seedStore,
  textOf,
  toastText,
} from './utils';

const LOAD = { timeout: 3000 };
const bagLink = (label: string) => screen.getByRole('link', { name: `Open bag, ${label}` });

describe('Listing screen — catalogue', () => {
  it('shows skeleton loading state, then 16 cards with image, brand, name, price, MRP and discount', async () => {
    const { container } = renderApp('/');

    // Loading state first.
    expect(screen.getByText('Loading the good stuff…')).toBeInTheDocument();
    expect(container.querySelector('.product-grid[aria-busy="true"]')).not.toBeNull();
    expect(screen.getByText('Loading products…')).toBeInTheDocument();

    // Catalogue arrives.
    expect(await screen.findByText('Showing 16 of 16 finds', {}, LOAD)).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(16);
    expect(bagLink('0 items')).toBeInTheDocument();

    const card = within(screen.getByRole('article', { name: 'Dhoop Chhaon Candle' }));
    expect(card.getByRole('img', { name: /lit amber glass candle/i })).toHaveAttribute(
      'src',
      '/images/products/dhoop-candle.webp',
    );
    expect(card.getByText('Nimbu Studio')).toBeInTheDocument();
    expect(card.getByRole('heading', { name: 'Dhoop Chhaon Candle' })).toBeInTheDocument();
    expect(card.getByText('₹649')).toBeInTheDocument();
    expect(card.getByText('₹899')).toBeInTheDocument();
    expect(card.getByText('28% off')).toBeInTheDocument();
    expect(
      card.getByRole('button', { name: 'Add Dhoop Chhaon Candle to bag, choose fragrance' }),
    ).toBeInTheDocument();
  });

  it('searches, sorts both ways + by discount, filters by category and price, and recovers from an empty result', async () => {
    const { user } = renderApp('/');
    await screen.findByText('Showing 16 of 16 finds', {}, LOAD);

    // Search.
    const search = screen.getByLabelText('Search products');
    await user.type(search, 'candle');
    expect(screen.getByText('Showing 1 of 16 finds')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Dhoop Chhaon Candle' })).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(search).toHaveValue('');
    expect(screen.getByText('Showing 16 of 16 finds')).toBeInTheDocument();

    // Sort: price low → high.
    const sort = screen.getByLabelText('Sort products');
    await user.selectOptions(sort, 'price-asc');
    let cards = screen.getAllByRole('article');
    expect(within(cards[0]).getByRole('heading').textContent).toBe('Eureka Sticky Notes');
    const ascPrices = cards.map((entry) => Number(textOf(entry.querySelector('.price-now')).replace(/[₹,]/g, '')));
    expect(ascPrices).toEqual([...ascPrices].sort((a, b) => a - b));
    expect(ascPrices[0]).toBe(199);
    expect(ascPrices[ascPrices.length - 1]).toBe(1499);

    // Sort: price high → low.
    await user.selectOptions(sort, 'price-desc');
    cards = screen.getAllByRole('article');
    expect(within(cards[cards.length - 1]).getByRole('heading').textContent).toBe(
      'Eureka Sticky Notes',
    );
    expect(textOf(cards[0].querySelector('.price-now'))).toBe('₹1,499');

    // Sort: biggest discount.
    await user.selectOptions(sort, 'discount');
    cards = screen.getAllByRole('article');
    const percents = cards.map((entry) =>
      Number(textOf(entry.querySelector('.price-off')).replace('% off', '')),
    );
    expect(percents).toEqual([...percents].sort((a, b) => b - a));
    expect(percents[0]).toBe(31);
    expect(within(cards[0]).getByRole('heading').textContent).toBe('Tota Ceramic Planter');

    // Filter by category chip.
    await user.click(screen.getByRole('button', { name: /^Kitchen/ }));
    expect(screen.getByRole('button', { name: /^Kitchen/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Showing 4 of 16 finds')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Dhoop Chhaon Candle' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Chai Chaupal Cup Set' })).toBeInTheDocument();

    // Price band filter + another category → empty state.
    await user.click(screen.getByRole('button', { name: /^Desk/ }));
    await user.selectOptions(screen.getByLabelText('Filter by price'), '1200-plus');
    expect(screen.getByText('Showing 0 of 16 finds')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'No matches in this basket.' })).toBeInTheDocument();
    expect(screen.queryAllByRole('article')).toHaveLength(0);

    // Recover with the empty-state CTA.
    await user.click(screen.getByRole('button', { name: /Clear filters & start over/ }));
    expect(screen.getByText('Showing 16 of 16 finds')).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(16);
    expect(screen.getByLabelText('Sort products')).toHaveValue('featured');
    expect(screen.getByLabelText('Filter by price')).toHaveValue('all');
    expect(screen.getByRole('button', { name: /^All/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('picks a variant with live price, adds to bag, updates the header count and survives a remount', async () => {
    const first = renderApp('/');
    await screen.findByText('Showing 16 of 16 finds', {}, LOAD);

    await first.user.click(
      screen.getByRole('button', { name: /^Add Chai Chaupal Cup Set to bag/ }),
    );
    const dialog = screen.getByRole('dialog', { name: 'Chai Chaupal Cup Set' });
    const picker = within(dialog);

    const setOf2 = picker.getByRole('radio', { name: 'Set of 2' });
    const setOf4 = picker.getByRole('radio', { name: /Set of 4/ });
    expect(setOf2).toHaveAttribute('aria-checked', 'true');
    expect(setOf4).toHaveAttribute('aria-checked', 'false');
    const pickerPrice = () => ({
      now: textOf(dialog.querySelector('.picker-price strong')),
      mrp: textOf(dialog.querySelector('.picker-price .price-mrp')),
      off: textOf(dialog.querySelector('.picker-price .price-off')),
    });
    expect(pickerPrice()).toEqual({ now: '₹1,099', mrp: '₹1,499', off: '27% off' });

    // Variant choice recalculates price, MRP and discount.
    await first.user.click(setOf4);
    expect(setOf4).toHaveAttribute('aria-checked', 'true');
    expect(pickerPrice()).toEqual({ now: '₹1,599', mrp: '₹2,199', off: '27% off' });

    // Quantity stepper inside the picker.
    const addButton = picker.getByRole('button', { name: /Add to bag/ });
    expect(addButton).toHaveTextContent('Add to bag · ₹1,599');
    await first.user.click(picker.getByRole('button', { name: 'Increase quantity' }));
    expect(picker.getByRole('button', { name: 'Increase quantity' })).toBeEnabled();
    expect(addButton).toHaveTextContent('Add to bag · ₹3,198');
    expect(addButton).not.toBeDisabled();

    await first.user.click(addButton);

    // Picker closes, toast confirms, header count updates.
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(toastText()).toContain('Added 2 × Chai Chaupal Cup Set (Set of 4) to your bag.');
    expect(toastText()).toContain('View bag');
    expect(bagLink('2 items')).toBeInTheDocument();

    // Persisted immediately.
    await waitFor(() =>
      expect(readStore().items).toEqual([
        { productId: 'chai-chaupal-cup-set', variantId: 'set-of-4', quantity: 2 },
      ]),
    );

    // Escape closes the picker without adding anything.
    await first.user.click(
      screen.getByRole('button', { name: /^Add Dhoop Chhaon Candle to bag/ }),
    );
    expect(screen.getByRole('dialog', { name: 'Dhoop Chhaon Candle' })).toBeInTheDocument();
    await first.user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(bagLink('2 items')).toBeInTheDocument();

    // Simulate a page refresh: unmount and mount a brand-new app instance.
    first.unmount();
    renderApp('/bag');

    expect(screen.getByRole('heading', { level: 1, name: 'Almost yours.' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Chai Chaupal Cup Set' })).toBeInTheDocument();
    expect(screen.getByLabelText('Set size')).toHaveValue('set-of-4');
    const aside = screen.getByRole('complementary', { name: 'Order summary' });
    expect(breakdown(aside, 'Amount payable')).toBe('₹3,198');
    expect(breakdown(aside, 'Delivery fee')).toContain('FREE');
    expect(bagLink('2 items')).toBeInTheDocument();
  });
});

describe('Bag screen', () => {
  it('shows every line detail and the full price breakdown with free delivery', () => {
    seedStore({ items: [chaiSet2()] });
    const { container } = renderApp('/bag');

    const items = within(screen.getByRole('region', { name: 'Items in your bag' }));
    const line = within(items.getByRole('listitem', { name: /Chai Chaupal Cup Set, Set of 2, quantity 1/ }));
    expect(line.getByRole('img', { name: /stoneware cups/i })).toHaveAttribute(
      'src',
      '/images/products/cup-set.webp',
    );
    expect(line.getByRole('heading', { name: 'Chai Chaupal Cup Set' })).toBeInTheDocument();
    expect(line.getByLabelText('Set size')).toHaveValue('set-of-2');
    expect(line.getByText('₹1,099')).toBeInTheDocument();
    expect(line.getByText('₹1,499')).toBeInTheDocument();
    expect(line.getByText('27% off')).toBeInTheDocument();
    expect(line.getByRole('button', { name: 'Decrease quantity of Chai Chaupal Cup Set' })).toBeDisabled();
    expect(textOf(line.getByRole('group', { name: 'Quantity for Chai Chaupal Cup Set' }).querySelector('output'))).toBe('1');
    expect(line.getByRole('button', { name: 'Remove' })).toBeInTheDocument();
    expect(line.getByRole('button', { name: /Move to wishlist/ })).toBeInTheDocument();

    const aside = screen.getByRole('complementary', { name: 'Order summary' });
    const box = within(aside);
    expect(breakdown(aside, 'Total MRP')).toBe('₹1,499');
    expect(breakdown(aside, 'Product discount')).toBe('− ₹400');
    expect(breakdown(aside, 'Delivery fee')).toContain('FREE');
    expect(textOf(aside.querySelector('.breakdown-strike'))).toBe('₹49');
    expect(breakdown(aside, 'Amount payable')).toBe('₹1,099');
    expect(textOf(aside.querySelector('.delivery-meter'))).toBe('Free delivery unlocked! Nice bag.');
    expect(textOf(aside.querySelector('.savings-highlight'))).toBe(
      "You're saving ₹400 on this order",
    );
    expect(box.getByRole('link', { name: /Find your best deal/ })).toHaveAttribute('href', '/coupons');
    expect(box.getByRole('link', { name: /Proceed to checkout/ })).toHaveAttribute('href', '/checkout');
    expect(container.querySelector('.applied-coupon')).toBeNull();
  });

  it('shows the add-more-for-free-delivery nudge, and the stepper unlocks free delivery live', async () => {
    seedStore({ items: [candle()] });
    const { user } = renderApp('/bag');

    const aside = screen.getByRole('complementary', { name: 'Order summary' });
    expect(textOf(aside.querySelector('.delivery-meter p'))).toBe('Add ₹350 more for free delivery');
    expect(breakdown(aside, 'Total MRP')).toBe('₹899');
    expect(breakdown(aside, 'Product discount')).toBe('− ₹250');
    expect(breakdown(aside, 'Delivery fee')).toBe('₹49');
    expect(breakdown(aside, 'Amount payable')).toBe('₹698');
    expect(aside.querySelector('[role="progressbar"]')).toHaveAttribute('aria-valuenow', '649');
    expect(aside.querySelector('[role="progressbar"]')).toHaveAttribute('aria-valuemax', '999');

    const increase = screen.getByRole('button', { name: 'Increase quantity of Dhoop Chhaon Candle' });
    await user.click(increase);

    expect(textOf(aside.querySelector('.delivery-meter p'))).toBe('Free delivery unlocked! Nice bag.');
    expect(breakdown(aside, 'Total MRP')).toBe('₹1,798');
    expect(breakdown(aside, 'Product discount')).toBe('− ₹500');
    expect(breakdown(aside, 'Delivery fee')).toContain('FREE');
    expect(breakdown(aside, 'Amount payable')).toBe('₹1,298');
    expect(textOf(aside.querySelector('.savings-highlight'))).toBe("You're saving ₹500 on this order");
    expect(bagLink('2 items')).toBeInTheDocument();
    expect(readStore().items).toEqual([
      { productId: 'dhoop-chhaon-candle', variantId: 'wild-fig', quantity: 2 },
    ]);

    await user.click(screen.getByRole('button', { name: 'Decrease quantity of Dhoop Chhaon Candle' }));
    expect(breakdown(aside, 'Amount payable')).toBe('₹698');
    expect(breakdown(aside, 'Delivery fee')).toBe('₹49');
    expect(screen.getByRole('button', { name: 'Decrease quantity of Dhoop Chhaon Candle' })).toBeDisabled();
  });

  it('changes variants in the bag, keeps the coupon while eligible, and drops it with a toast when the bag falls below its minimum', async () => {
    seedStore({ items: [chaiSet2(2)], couponCode: 'BIGSIP' });
    const { user } = renderApp('/bag');

    const aside = screen.getByRole('complementary', { name: 'Order summary' });
    expect(textOf(aside.querySelector('.applied-coupon'))).toContain('BIGSIP applied');
    expect(breakdown(aside, 'Total MRP')).toBe('₹2,998');
    expect(breakdown(aside, 'Product discount')).toBe('− ₹800');
    expect(breakdown(aside, 'Coupon discount (BIGSIP)')).toBe('− ₹300');
    expect(breakdown(aside, 'Delivery fee')).toContain('FREE');
    expect(breakdown(aside, 'Amount payable')).toBe('₹1,898');

    // Change the variant in the bag → higher price, same quantity, coupon still capped at ₹300.
    const variantSelect = screen.getByLabelText('Set size');
    await user.selectOptions(variantSelect, 'set-of-4');
    expect(variantSelect).toHaveValue('set-of-4');
    const line = within(screen.getByRole('listitem', { name: /Chai Chaupal Cup Set, Set of 4, quantity 2/ }));
    expect(line.getByText('₹1,599')).toBeInTheDocument();
    expect(line.getByText('₹3,198 total')).toBeInTheDocument();
    expect(breakdown(aside, 'Amount payable')).toBe('₹2,898');
    expect(breakdown(aside, 'Coupon discount (BIGSIP)')).toBe('− ₹300');

    // Back to Set of 2 (the line remounts under a new key, so query the select again).
    await user.selectOptions(screen.getByLabelText('Set size'), 'set-of-2');
    expect(screen.getByLabelText('Set size')).toHaveValue('set-of-2');
    expect(breakdown(aside, 'Amount payable')).toBe('₹1,898');

    // Drop quantity to 1: subtotal ₹1,099 is below BIGSIP's ₹1,499 minimum.
    await user.click(screen.getByRole('button', { name: 'Decrease quantity of Chai Chaupal Cup Set' }));
    expect(toastText()).toContain('Coupon BIGSIP was removed because this bag no longer meets its minimum.');
    expect(aside.querySelector('.applied-coupon')).toBeNull();
    expect(aside.querySelector('.coupon-cta')).not.toBeNull();
    expect(breakdown(aside, 'Amount payable')).toBe('₹1,099');
    expect(breakdown(aside, 'Delivery fee')).toContain('FREE');
    expect(readStore().couponCode).toBeNull();
    expect(readStore().items).toEqual([
      { productId: 'chai-chaupal-cup-set', variantId: 'set-of-2', quantity: 1 },
    ]);
  });

  it('removes lines with Undo, moves lines to the wishlist, and shows the empty-bag state when the last line goes', async () => {
    seedStore({ items: [candle(2), chaiSet2()] });
    const { user } = renderApp('/bag');

    expect(bagLink('3 items')).toBeInTheDocument();
    const aside = screen.getByRole('complementary', { name: 'Order summary' });
    expect(breakdown(aside, 'Amount payable')).toBe('₹2,397');

    // Remove the candle line → toast with Undo.
    const candleLine = () =>
      within(screen.getByRole('listitem', { name: 'Dhoop Chhaon Candle, Wild Fig, quantity 2' }));
    await user.click(candleLine().getByRole('button', { name: 'Remove' }));
    expect(screen.queryByRole('listitem', { name: /Dhoop Chhaon Candle/ })).toBeNull();
    expect(toastText()).toContain('Removed Dhoop Chhaon Candle from your bag.');
    expect(breakdown(aside, 'Amount payable')).toBe('₹1,099');
    expect(bagLink('1 item')).toBeInTheDocument();

    // Undo puts the line back, in its old spot, with the old quantity.
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(toastText()).toContain('Dhoop Chhaon Candle is back in your bag.');
    const listItems = screen.getAllByRole('listitem').filter((entry) => entry.classList.contains('bag-item'));
    expect(listItems).toHaveLength(2);
    expect(listItems[0]).toHaveAccessibleName('Dhoop Chhaon Candle, Wild Fig, quantity 2');
    expect(breakdown(aside, 'Amount payable')).toBe('₹2,397');
    expect(bagLink('3 items')).toBeInTheDocument();

    // Move the candle line to the wishlist.
    await user.click(candleLine().getByRole('button', { name: /Move to wishlist/ }));
    expect(toastText()).toContain('Moved Dhoop Chhaon Candle to your wishlist.');
    expect(screen.getByRole('button', { name: 'Open wishlist, 1 saved' })).toBeInTheDocument();
    expect(readStore().wishlist).toEqual(['dhoop-chhaon-candle']);
    expect(screen.queryByRole('listitem', { name: /Dhoop Chhaon Candle/ })).toBeNull();

    // Remove the last line → empty bag state; Undo restores it.
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Nothing in here yet.' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Start shopping/ })).toHaveAttribute('href', '/#catalogue');
    expect(toastText()).toContain('Removed Chai Chaupal Cup Set from your bag.');
    expect(bagLink('0 items')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Almost yours.' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Chai Chaupal Cup Set' })).toBeInTheDocument();
    expect(bagLink('1 item')).toBeInTheDocument();
    expect(readStore().items).toEqual([
      { productId: 'chai-chaupal-cup-set', variantId: 'set-of-2', quantity: 1 },
    ]);
  });

  it('removes an applied coupon from the bag summary', async () => {
    seedStore({ items: [chaiSet2(2)], couponCode: 'BIGSIP' });
    const { user } = renderApp('/bag');

    const aside = screen.getByRole('complementary', { name: 'Order summary' });
    expect(breakdown(aside, 'Amount payable')).toBe('₹1,898');

    await user.click(screen.getByRole('button', { name: 'Remove coupon BIGSIP' }));
    expect(toastText()).toContain('Coupon BIGSIP removed. You can reapply it any time.');
    expect(aside.querySelector('.applied-coupon')).toBeNull();
    expect(breakdown(aside, 'Coupon discount (BIGSIP)')).toBe('');
    expect(breakdown(aside, 'Amount payable')).toBe('₹2,198');
    expect(screen.getByRole('link', { name: /Find your best deal/ })).toHaveAttribute('href', '/coupons');
    expect(readStore().couponCode).toBeNull();
  });
});
