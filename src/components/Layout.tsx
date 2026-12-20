import {
  Check,
  Heart,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Ticket,
  Truck,
} from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { useUI } from '../context/UIContext';

/* ------------------------------- Logo ----------------------------------- */

export function Logo({ className = '' }: { className?: string }) {
  return (
    <Link to="/" className={`logo ${className}`} aria-label="Nimbu — go to shop">
      <span className="logo__word">
        nimbu<span className="logo__dot">.</span>
      </span>
      <svg className="logo__leaf" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3c4 2 6 6 3 10-2 3-6 5-9 4 0-5 2-10 6-14Z" fill="currentColor" />
        <path d="M4 21c3-5 6-9 10-12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </Link>
  );
}

/* ----------------------------- Top ticker -------------------------------- */

const TICKER_ITEMS = [
  'FREE DELIVERY OVER ₹999',
  '10% OFF WITH CODE NIMBU10',
  'COD AVAILABLE UNDER ₹5,000',
  'SMALL-BATCH GOODS, BIG JOY',
  'DEMO STORE · NO REAL PAYMENTS',
];

export function TopTicker() {
  const group = (
    <span className="ticker__group">
      {TICKER_ITEMS.map((item) => (
        <span className="ticker__item" key={item}>
          {item}
          <Sparkles size={13} strokeWidth={2.4} aria-hidden="true" />
        </span>
      ))}
    </span>
  );

  return (
    <div
      className="ticker"
      aria-label="Free delivery over ₹999. Get 10% off with code NIMBU10. Cash on delivery available under ₹5,000. This is a demo store with mock payments."
    >
      <div className="ticker__track" aria-hidden="true">
        {group}
        {group}
      </div>
    </div>
  );
}

/* ------------------------------- Header ---------------------------------- */

export function Header() {
  const { quote, state } = useStore();
  const { openWishlist } = useUI();
  const itemLabel = `${quote.totalItems} item${quote.totalItems === 1 ? '' : 's'}`;
  const savedLabel = `${state.wishlist.length} saved`;

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Logo />

        <nav className="main-nav" aria-label="Primary">
          <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}>
            Shop
          </NavLink>
          <NavLink
            to="/coupons"
            className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
          >
            Coupons
            <Ticket size={16} strokeWidth={2.2} aria-hidden="true" />
          </NavLink>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="icon-btn header-wish"
            aria-label={`Open wishlist, ${savedLabel}`}
            onClick={openWishlist}
          >
            <Heart
              size={21}
              strokeWidth={2.1}
              fill={state.wishlist.length > 0 ? 'currentColor' : 'none'}
            />
            {state.wishlist.length > 0 && (
              <span className="header-wish__count" aria-hidden="true">
                {state.wishlist.length}
              </span>
            )}
          </button>

          <Link to="/bag" className="bag-btn" aria-label={`Open bag, ${itemLabel}`}>
            <ShoppingBag size={19} strokeWidth={2.2} aria-hidden="true" />
            <span className="bag-btn__label">Bag</span>
            <span className="bag-btn__count" key={quote.totalItems} aria-hidden="true">
              {quote.totalItems}
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}

/* ----------------------------- Flow steps -------------------------------- */

type FlowStepId = 'bag' | 'coupons' | 'checkout' | 'done';

const FLOW_STEPS: Array<{ id: FlowStepId; label: string; to?: string }> = [
  { id: 'bag', label: 'Bag', to: '/bag' },
  { id: 'coupons', label: 'Coupon', to: '/coupons' },
  { id: 'checkout', label: 'Checkout', to: '/checkout' },
  { id: 'done', label: 'Done' },
];

export function FlowSteps({ current }: { current: FlowStepId }) {
  const currentIndex = FLOW_STEPS.findIndex((step) => step.id === current);

  return (
    <nav className="flow-steps" aria-label="Checkout progress">
      <ol>
        {FLOW_STEPS.map((step, index) => {
          const status = index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'todo';
          const inner = (
            <>
              <span className="flow-steps__dot" aria-hidden="true">
                {status === 'done' ? <Check size={13} strokeWidth={3} /> : index + 1}
              </span>
              <span className="flow-steps__label">{step.label}</span>
            </>
          );
          return (
            <li
              key={step.id}
              className={`flow-steps__item is-${status}`}
              aria-current={status === 'current' ? 'step' : undefined}
            >
              {status === 'done' && step.to ? (
                <Link to={step.to} className="flow-steps__link">
                  {inner}
                </Link>
              ) : (
                <span className="flow-steps__link">{inner}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ------------------------------- Footer ---------------------------------- */

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="container footer-top">
        <div className="footer-brand">
          <Logo className="logo--footer" />
          <p>
            Small-batch goods for everyday living. Thoughtfully picked, priced with a little
            zing, and delivered to your doorstep.
          </p>
          <div className="footer-badges">
            <span>
              <Truck size={15} aria-hidden="true" /> Free delivery over ₹999
            </span>
            <span>
              <ShieldCheck size={15} aria-hidden="true" /> 100% mock payments
            </span>
          </div>
        </div>

        <nav className="footer-col" aria-label="Shop links">
          <h2>Shop</h2>
          <Link to="/#catalogue">All goods</Link>
          <Link to="/coupons">Coupons &amp; offers</Link>
          <Link to="/bag">Your bag</Link>
          <Link to="/checkout">Checkout</Link>
        </nav>

        <div className="footer-col">
          <h2>Good to know</h2>
          <p>Free delivery unlocks at ₹999. Below that, a flat ₹49.</p>
          <p>Cash on delivery is available on orders under ₹5,000.</p>
          <p>Payments, cards and order confirmations here are fully mocked.</p>
        </div>
      </div>

      <div className="footer-wordmark" aria-hidden="true">
        nimbu<span>.</span>
      </div>

      <div className="container footer-bottom">
        <span>© {year} Nimbu Goods · demo storefront</span>
        <span>Built for the Quickeee Engineering Assignment</span>
      </div>
    </footer>
  );
}

/* --------------------------- Layout + helpers ----------------------------- */

export function ScrollToTop() {
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      const frame = window.requestAnimationFrame(() => {
        const target = document.getElementById(id);
        if (target) {
          const reduce =
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        } else {
          window.scrollTo(0, 0);
        }
      });
      return () => window.cancelAnimationFrame(frame);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash, key]);

  return null;
}

/** Route-change focus management for screen-reader and keyboard users. */
export function RouteAnnouncer() {
  const { pathname } = useLocation();
  useEffect(() => {
    const main = document.getElementById('main-content');
    if (main) main.focus({ preventScroll: true });
  }, [pathname]);
  return null;
}

export function Layout() {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <TopTicker />
      <Header />
      <main id="main-content" className="site-main" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
}: {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  align?: 'left' | 'center';
}) {
  return (
    <div className={`section-heading section-heading--${align}`}>
      <p className="eyebrow">{eyebrow}</p>
      <h2>{title}</h2>
      {description && <p className="section-heading__desc">{description}</p>}
    </div>
  );
}
