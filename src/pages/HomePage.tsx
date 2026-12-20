import {
  ArrowDown,
  ArrowRight,
  ArrowUpDown,
  ChevronDown,
  PackageCheck,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Ticket,
  Truck,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/ProductGridSkeleton';
import { CATEGORIES, PRODUCTS, getProduct } from '../data/products';
import {
  DEFAULT_FILTERS,
  PRICE_BANDS,
  SORT_OPTIONS,
  countActiveFilters,
  filterAndSortProducts,
  type CatalogFilters,
  type CategoryFilter,
} from '../lib/catalog';
import type { PriceBand, SortKey } from '../types';

const LOADING_DELAY_MS = 850;

const BAND_ITEMS = [
  'SMALL BATCH',
  'MADE FOR INDIAN HOMES',
  'NO BORING FINDS',
  'FREE DELIVERY OVER ₹999',
  '7-DAY EASY RETURNS',
];

const HERO_CANDLE = getProduct('dhoop-chhaon-candle')!;
const HERO_PLANTER = getProduct('tota-ceramic-planter')!;

function scrollToCatalogue() {
  const target = document.getElementById('catalogue');
  if (!target) return;
  const reduce =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}

export default function HomePage() {
  const [filters, setFilters] = useState<CatalogFilters>(DEFAULT_FILTERS);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsLoading(false), LOADING_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const visible = useMemo(() => filterAndSortProducts(PRODUCTS, filters), [filters]);
  const activeFilterCount = countActiveFilters(filters);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      All: PRODUCTS.length,
      Home: 0,
      Kitchen: 0,
      Desk: 0,
      'Self Care': 0,
    };
    for (const product of PRODUCTS) counts[product.category] += 1;
    return counts;
  }, []);

  const updateFilter = <K extends keyof CatalogFilters>(key: K, value: CatalogFilters[K]) => {
    setFilters((previous) => ({ ...previous, [key]: value }));
  };

  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  const band = (
    <span className="marquee-band__group">
      {BAND_ITEMS.map((item) => (
        <span className="marquee-band__item" key={item}>
          {item}
          <Sparkles size={18} strokeWidth={2.4} aria-hidden="true" />
        </span>
      ))}
    </span>
  );

  return (
    <div className="page home-page">
      {/* ------------------------------- Hero ------------------------------ */}
      <div className="container">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="hero-eyebrow">
              <span className="hero-eyebrow__dot" aria-hidden="true" />
              NEW DROP · VOL. 04
              <span className="hero-eyebrow__sep" aria-hidden="true" />
              MADE FOR INDIAN HOMES
            </p>

            <h1 id="hero-title" className="hero-title">
              Good things.
              <br />{' '}
              <span className="hero-title__tangy">
                Tangy
                <svg
                  className="hero-title__swoosh"
                  viewBox="0 0 240 22"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 15C52 4 130 2 236 9"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                  <path
                    d="M18 20C78 11 144 10 214 14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    opacity="0.55"
                  />
                </svg>
              </span>{' '}
              prices.
            </h1>

            <p className="hero-lede">
              Small-batch finds for your home, kitchen, desk and self-care rituals — designed to
              make everyday life a little less ordinary.
            </p>

            <div className="hero-actions">
              <a
                href="#catalogue"
                className="btn btn--primary btn--lg"
                onClick={(event) => {
                  event.preventDefault();
                  scrollToCatalogue();
                }}
              >
                Shop the drop
                <ArrowDown size={18} strokeWidth={2.5} aria-hidden="true" />
              </a>
              <Link to="/coupons" className="btn btn--ghost btn--lg">
                <Ticket size={18} strokeWidth={2.2} aria-hidden="true" />
                See coupons
              </Link>
            </div>

            <div className="hero-proof">
              <div className="avatar-stack" aria-hidden="true">
                <span style={{ background: '#FF5B22', color: '#171712' }}>A</span>
                <span style={{ background: '#2F4BFF', color: '#FFFDF5' }}>M</span>
                <span style={{ background: '#F7B6C8', color: '#171712' }}>R</span>
                <span style={{ background: '#D7F25B', color: '#171712' }}>+</span>
              </div>
              <div>
                <div className="hero-proof__stars">
                  <strong>4.8</strong>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} size={13} strokeWidth={0} fill="currentColor" aria-hidden="true" />
                  ))}
                  <span>from 2,400+ happy homes</span>
                </div>
                <p>Free delivery over ₹999 · COD under ₹5,000</p>
              </div>
            </div>
          </div>

          <div className="hero-art" aria-hidden="true">
            <div className="hero-blob" />
            <span className="hero-spark hero-spark--one">✦</span>
            <span className="hero-spark hero-spark--two">✦</span>

            <div className="hero-shot hero-shot--main" style={{ background: HERO_CANDLE.tint }}>
              <img
                src={HERO_CANDLE.image}
                alt=""
                width={800}
                height={1000}
                fetchPriority="high"
                decoding="async"
              />
            </div>

            <div className="hero-shot hero-shot--small" style={{ background: HERO_PLANTER.tint }}>
              <img
                src={HERO_PLANTER.image}
                alt=""
                width={800}
                height={1000}
                decoding="async"
              />
            </div>

            <div className="hero-sticker hero-sticker--delivery">
              <span className="hero-sticker__icon">
                <Truck size={20} strokeWidth={2.3} />
              </span>
              <span>
                <strong>Free delivery</strong>
                <small>on orders over ₹999</small>
              </span>
            </div>

            <div className="hero-sticker hero-sticker--code">
              <span>
                <small>Use code</small>
                <strong>NIMBU10</strong>
              </span>
              <span className="hero-sticker__off">
                10%
                <br />
                off
              </span>
            </div>

            <div className="hero-rotator">
              <svg viewBox="0 0 132 132">
                <defs>
                  <path
                    id="hero-rotator-path"
                    d="M66,66 m-47,0 a47,47 0 1,1 94,0 a47,47 0 1,1 -94,0"
                  />
                </defs>
                <text>
                  <textPath href="#hero-rotator-path" startOffset="0">
                    SMALL BATCH • BIG JOY • NIMBU GOODS •
                  </textPath>
                </text>
              </svg>
              <span className="hero-rotator__center">
                <Sparkles size={22} strokeWidth={2.2} />
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* ----------------------------- Marquee ----------------------------- */}
      <div className="marquee-wrap" aria-hidden="true">
        <div className="marquee-band">
          <div className="marquee-band__track">
            {band}
            {band}
          </div>
        </div>
      </div>

      {/* ---------------------------- Catalogue ---------------------------- */}
      <section id="catalogue" className="container catalogue" aria-label="Product catalogue">
        <div className="catalogue-head">
          <div>
            <p className="eyebrow">THE GOODS · {PRODUCTS.length} FINDS</p>
            <h2 className="catalogue-title">
              Find your next <em>favourite.</em>
            </h2>
          </div>
          <p className="catalogue-lede">
            Home, kitchen, desk and self-care things that make ordinary days feel a bit more
            yours. All prices include taxes — no surprises at checkout.
          </p>
        </div>

        <div className="catalogue-controls">
          <div className="search-field">
            <Search size={19} strokeWidth={2.2} aria-hidden="true" />
            <label htmlFor="catalogue-search" className="sr-only">
              Search products
            </label>
            <input
              id="catalogue-search"
              type="search"
              placeholder="Search candles, mugs, journals…"
              value={filters.search}
              onChange={(event) => updateFilter('search', event.target.value)}
              autoComplete="off"
              enterKeyHint="search"
            />
            {filters.search && (
              <button
                type="button"
                className="search-clear"
                aria-label="Clear search"
                onClick={() => updateFilter('search', '')}
              >
                <X size={16} strokeWidth={2.6} />
              </button>
            )}
          </div>

          <div className="select-field">
            <ArrowUpDown size={17} strokeWidth={2.2} aria-hidden="true" />
            <label htmlFor="sort-select" className="sr-only">
              Sort products
            </label>
            <select
              id="sort-select"
              value={filters.sort}
              onChange={(event) => updateFilter('sort', event.target.value as SortKey)}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  Sort: {option.label}
                </option>
              ))}
            </select>
            <ChevronDown size={17} strokeWidth={2.4} aria-hidden="true" className="select-chevron" />
          </div>

          <div className="select-field">
            <span className="select-field__rupee" aria-hidden="true">
              ₹
            </span>
            <label htmlFor="price-select" className="sr-only">
              Filter by price
            </label>
            <select
              id="price-select"
              value={filters.priceBand}
              onChange={(event) => updateFilter('priceBand', event.target.value as PriceBand)}
            >
              {PRICE_BANDS.map((priceBand) => (
                <option key={priceBand.value} value={priceBand.value}>
                  Price: {priceBand.label}
                </option>
              ))}
            </select>
            <ChevronDown size={17} strokeWidth={2.4} aria-hidden="true" className="select-chevron" />
          </div>
        </div>

        <div className="category-row">
          <div className="category-chips" role="group" aria-label="Filter by category">
            {(['All', ...CATEGORIES] as CategoryFilter[]).map((category) => {
              const active = filters.category === category;
              return (
                <button
                  key={category}
                  type="button"
                  className={`chip${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => updateFilter('category', category)}
                >
                  {category}
                  <span className="chip__count">{categoryCounts[category]}</span>
                </button>
              );
            })}
          </div>

          <div className="catalogue-meta">
            <p role="status" aria-live="polite">
              {isLoading
                ? 'Loading the good stuff…'
                : `Showing ${visible.length} of ${PRODUCTS.length} finds`}
            </p>
            {activeFilterCount > 0 && (
              <button type="button" className="link-btn" onClick={resetFilters}>
                Clear all
              </button>
            )}
          </div>
        </div>

        {isLoading ? (
          <ProductGridSkeleton count={8} />
        ) : visible.length > 0 ? (
          <div
            className="product-grid"
            key={`${filters.category}-${filters.priceBand}-${filters.sort}`}
          >
            {visible.map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} eager={index < 4} />
            ))}
          </div>
        ) : (
          <div className="catalogue-empty">
            <div className="catalogue-empty__art" aria-hidden="true">
              <span className="catalogue-empty__lemon" />
              <Search size={46} strokeWidth={1.6} />
            </div>
            <h3>No matches in this basket.</h3>
            <p>
              We couldn't find anything for that combo. Try a different spelling, or loosen a
              filter or two.
            </p>
            <button type="button" className="btn btn--primary" onClick={resetFilters}>
              Clear filters &amp; start over
              <ArrowRight size={17} strokeWidth={2.4} />
            </button>
          </div>
        )}
      </section>

      {/* ------------------------------ Promise ---------------------------- */}
      <section className="container promise-section" aria-label="The Nimbu promise">
        <div className="promise-card promise-card--lime">
          <span className="promise-card__icon">
            <Truck size={24} strokeWidth={2.1} />
          </span>
          <div>
            <h3>Free delivery over ₹999</h3>
            <p>Otherwise a flat ₹49. No hidden charges, ever — we show it all before you pay.</p>
          </div>
        </div>
        <div className="promise-card promise-card--butter">
          <span className="promise-card__icon">
            <RotateCcw size={24} strokeWidth={2.1} />
          </span>
          <div>
            <h3>7-day no-drama returns</h3>
            <p>Changed your mind? Send it back within a week. We'll keep the process boringly simple.</p>
          </div>
        </div>
        <div className="promise-card promise-card--rose">
          <span className="promise-card__icon">
            <PackageCheck size={24} strokeWidth={2.1} />
          </span>
          <div>
            <h3>Packed with care</h3>
            <p>Every order is wrapped plastic-free and checked by a human before it leaves us.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
