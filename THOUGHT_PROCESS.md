# Thought process

## What I optimised for

The brief asked for a complete, good-looking, responsive shopping flow with correct money maths and solid state handling — not a backend. I treated it as a small product: the five required screens had to feel like one connected journey, and the “unhappy” paths (empty states, invalid coupon, failed payment, COD limit, expired offer) had to be as considered as the happy path.

## Brand and visual direction

I gave the store a distinct identity (**nimbu.** — “Tangy goods for everyday living”) instead of a generic e-commerce clone. The look is warm “paper” + ink, with lime/tang accents, ticket-style coupons, sticker badges and Bricolage Grotesque / DM Sans / Space Mono typography. The goal was character without hurting clarity: prices, totals, CTA labels and form errors stay plain and readable.

## Structure

- **`src/data`** holds the mock catalogue, coupons, addresses and delivery slots (16 products, 7 coupons).
- **`src/lib`** holds pure logic: pricing/quotes, coupon evaluation, payment validation/formatting, address validation, receipt text, delivery slots, formatting. Keeping this pure made the money rules easy to unit test.
- **`src/state` + `src/context`** hold the bag/wishlist/coupon/address/order state in a reducer. A derived quote (`calculateQuote`) is recomputed from items + coupon, so totals stay in sync everywhere.
- **`src/pages`** map 1:1 to the required screens; **`src/components`** hold reusable pieces (product card, bag row, payment panel, modals, toasts, layout).

## Key decisions

- **Totals are derived, not stored.** `subtotal`, product discount, coupon discount, delivery fee and payable amount come from `calculateQuote`. The delivery-fee threshold uses the post-coupon amount (`subtotal - couponDiscount`): free at `₹999+`, else `₹49`.
- **One coupon at a time.** Applying a new code replaces the old one. If the bag changes and the applied coupon no longer qualifies, the store removes it and surfaces a toast so the user understands why.
- **Variant-aware bag lines.** A line is keyed by product + variant. Changing a variant in the bag re-keys the line and merges quantities if needed.
- **Persistence.** Bag/coupon/wishlist/address/payment preference are saved to `localStorage` (`nimbu.store.v1`). Card numbers/CVV/expiry are never stored; only the last-used method (and non-sensitive choice like UPI app/bank) is remembered.
- **Payment is mock but realistic.** UPI IDs are format-validated; cards are grouped, Luhn-checked, network-detected (Visa/Mastercard/RuPay), and expiry/CVV/name validated. The “Pay” action shows a processing state, blocks double submit, and supports a deterministic mock failure (`fail@upi`) with retry/change-method.
- **COD rule.** Cash on Delivery is enabled only when the payable amount is under `₹5,000` and is explained clearly when unavailable.

## Accessibility and responsiveness

I used semantic headings/labels, native inputs where practical, visible focus styles, keyboard-operable controls, `aria-live` toasts, and dialog focus handling. Layouts were built mobile-first and checked from 360px up to 1440px (sticky mobile pay bar, desktop summary panel, wrapping grids).

## Testing

- **Unit tests (Vitest)** cover formatting, pricing maths, coupon eligibility/discounts, payment validation, address validation, delivery slots, receipt text, catalogue helpers and the store reducer.
- **Integration tests (RTL)** cover the main flows: listing filter/sort/search, variant add, bag updates, coupon apply/remove/replace, checkout validation, mock payment outcomes, and success/reset.
- **Playwright e2e** covers the full happy path, coupon rules, payment methods/failure path, address changes, success actions, responsive overflow checks and screenshot capture.

## If I had more time

I’d add a small serverless order record, richer product imagery per variant, and a proper share-sheet/image receipt. I’d also run broader cross-browser/device visual QA and tighten animation performance budgets further.
