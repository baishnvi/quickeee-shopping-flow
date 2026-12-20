# nimbu. — QuickCart frontend assignment

**nimbu.** is a small, mobile-first shopping web app: a warm, editorial “indie Indian” storefront with a complete mock purchase flow.

> Demo only. There is no backend, no real payments, and no real card details are collected or stored.

## What’s inside

The full shopping journey, end to end:

1. **Product listing** — 16 products across Home, Kitchen, Desk and Self Care, with image/brand/name/price/MRP/discount, sort (price low→high, high→low, discount), category filter, search, wishlist, a quick variant picker, skeleton loading and an empty state.
2. **Bag** — quantity stepper, remove (with undo), variant change in-bag, move to wishlist, price breakdown (total MRP, product discount, coupon discount, delivery fee, amount payable), free-delivery nudge (`₹49` fee, free over `₹999`), and an empty-bag state.
3. **Coupons** — 7 mock coupons (flat + percentage with cap), split into Available / Unavailable with clear reasons, one coupon at a time, best-offer highlight, manual code entry with validation, and expandable terms.
4. **Checkout & payment** — saved mock addresses (change/add), delivery slot, sticky order total (mobile pay bar + desktop side panel), UPI (GPay/PhonePe/Paytm or UPI ID), Card (number grouping, expiry/CVV/name, Visa/Mastercard/RuPay detection), Net Banking, and COD (only for orders under `₹5,000`). The Pay button shows the exact amount and stays disabled until the details are valid. A mock processing state prevents double submission.
5. **Payment success / failure** — clear success state with a small confetti celebration, order id, amount, payment method, date/time, item summary, delivery estimate, and receipt download/share. “Continue shopping” clears the bag. A mock failure path is available and can be retried.

The bag, coupon, wishlist and last-used payment preference persist in `localStorage` (`nimbu.store.v1`), so a refresh keeps the bag intact.

## Tech

- [Vite](https://vite.dev/) + [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [React Router](https://reactrouter.com/) for client-side routing
- Plain CSS (custom design system, no UI framework)
- [Vitest](https://vitest.dev/) + [React Testing Library](https://testing-library.com/) for unit/integration tests
- [Playwright](https://playwright.dev/) for end-to-end, responsive and screenshot flows

## Run it locally

```bash
npm install
npm run dev
```

Then open the URL printed by Vite (usually `http://localhost:5173`).

Other scripts:

```bash
npm run build        # production build
npm run preview      # preview the production build
npm run typecheck    # TypeScript (no emit)
npm run test         # unit + integration tests (Vitest)
npm run test:watch   # Vitest watch mode
npm run test:e2e     # Playwright end-to-end tests
```

The first Playwright run needs the browser installed once:

```bash
npx playwright install chromium
```

## Demo payment details (mock only)

Use **only** these demo values — never real card details.

| Method | What to use |
|---|---|
| UPI (success) | Pick Google Pay / PhonePe / Paytm, or enter a valid UPI ID like `aarav@okhdfc` |
| UPI (failure) | Enter `fail@upi` to trigger the mock failure + retry flow |
| Card (Visa) | `4242 4242 4242 4242`, expiry `12/34`, CVV `123`, name `AARAV SHARMA` |
| Card (Mastercard) | `5555 5555 5555 4444`, expiry `09/33`, CVV `737`, name `AARAV SHARMA` |
| Card (RuPay) | `6070 0000 0000 0002`, expiry `06/32`, CVV `456`, name `AARAV SHARMA` |
| Net Banking | Pick any listed bank (HDFC / ICICI / SBI / Axis / Kotak / …) |
| Cash on Delivery | Available when the payable amount is under `₹5,000` |

## Coupons to try

| Code | Offer | Min. order |
|---|---:|---:|
| `NIMBU10` | 10% off (up to `₹150`) | `₹499` |
| `TANGY200` | Flat `₹200` off | `₹999` |
| `WEEKEND100` | Flat `₹100` off | `₹799` |
| `BIGSIP` | 15% off (up to `₹300`) | `₹1,499` |
| `HOME20` | 20% off home picks (up to `₹500`) | `₹2,499` |
| `LOYALTY250` | Flat `₹250` off | `₹1,999` |
| `SORRY50` | Flat `₹50` off (expired, shows the unavailable state) | `₹299` |

## Project structure

```text
src/
  components/   reusable UI (layout, product/bag/coupon pieces, payment panel, modals, toast)
  context/      store + toast providers
  data/         mock products, coupons, addresses, delivery slots
  hooks/        small UI hooks
  lib/          pure logic (pricing, coupons, payment, validation, formatting, receipt)
  pages/        the five screens + 404
  state/        reducer, persistence, derived quote
  styles/       tokens + per-screen CSS
  types/        shared TypeScript types
e2e/            Playwright flows + screenshot spec
public/images/  local product images (WebP)
docs/           screenshots and notes
```

## Notes

- Money is formatted in the Indian numbering system everywhere (`₹1,299`, `₹12,499`).
- Responsive from 360px to 1440px.
- Accessibility: labelled form controls, visible focus, keyboard-friendly controls, live regions for toasts/updates, and semantic structure.
- No real personal or payment data is collected. Card numbers are only validated in-browser for the demo and are never stored.

## Deploy

The app is a static Vite build (`npm run build` → `dist/`). `vercel.json` includes an SPA rewrite so client-side routes work on refresh. A `public/_redirects` file is included for Netlify-style hosting.
