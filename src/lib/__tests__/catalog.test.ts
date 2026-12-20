import { describe, expect, it } from 'vitest';
import { CATEGORIES, PRODUCTS, getProduct, getVariant, variantMrp, variantPrice } from '../../data/products';
import type { Product } from '../../types';
import {
  DEFAULT_FILTERS,
  PRICE_BANDS,
  SORT_OPTIONS,
  countActiveFilters,
  filterAndSortProducts,
  matchesSearch,
  type CatalogFilters,
} from '../catalog';
import { discountPercent } from '../format';

const filters = (overrides: Partial<CatalogFilters> = {}): CatalogFilters => ({
  ...DEFAULT_FILTERS,
  ...overrides,
});

describe('product catalogue data', () => {
  it('has at least 12 products with unique IDs and complete card fields', () => {
    expect(PRODUCTS.length).toBeGreaterThanOrEqual(12);
    const ids = new Set(PRODUCTS.map((product) => product.id));
    expect(ids.size).toBe(PRODUCTS.length);

    for (const product of PRODUCTS) {
      expect(product.name.length).toBeGreaterThan(2);
      expect(product.brand.length).toBeGreaterThan(1);
      expect(product.image).toMatch(/^\/images\/products\/.+\.webp$/);
      expect(product.imageAlt.length).toBeGreaterThan(10);
      expect(product.tint).toMatch(/^#[0-9A-F]{6}$/i);
      expect(product.tag.length).toBeGreaterThan(1);
      expect(product.price).toBeGreaterThan(0);
      expect(product.mrp).toBeGreaterThan(product.price);
      expect(discountPercent(product.price, product.mrp)).toBeGreaterThan(0);
      expect(product.rating).toBeGreaterThanOrEqual(1);
      expect(product.rating).toBeLessThanOrEqual(5);
      expect(product.reviews).toBeGreaterThan(0);
      expect(product.description.length).toBeGreaterThan(30);
      expect(product.variants.length).toBeGreaterThanOrEqual(2);
      const variantIds = new Set(product.variants.map((variant) => variant.id));
      expect(variantIds.size).toBe(product.variants.length);
      expect(product.variantLabel.length).toBeGreaterThan(1);
    }
  });

  it('covers all four categories with several products each', () => {
    expect(CATEGORIES).toEqual(['Home', 'Kitchen', 'Desk', 'Self Care']);
    for (const category of CATEGORIES) {
      const count = PRODUCTS.filter((product) => product.category === category).length;
      expect(count).toBeGreaterThanOrEqual(3);
    }
  });

  it.each([
    [0, 1],
    [1, 1],
    [2, 1],
    [3, 1],
  ])('gives every product at least two variants and resolves variant pricing', (_index, minimum) => {
    for (const product of PRODUCTS) {
      expect(product.variants.length).toBeGreaterThanOrEqual(minimum);
      for (const variant of product.variants) {
        expect(getVariant(product, variant.id)).toEqual(variant);
        expect(variantPrice(product, variant)).toBe(product.price + (variant.priceDelta ?? 0));
        expect(variantMrp(product, variant)).toBe(product.mrp + (variant.mrpDelta ?? 0));
      }
    }
  });

  it('returns safe fallbacks for unknown products or variants', () => {
    const product = getProduct('dhoop-chhaon-candle')!;
    expect(getProduct('ghost')).toBeUndefined();
    expect(getVariant(product, 'ghost')).toBeUndefined();
    expect(variantPrice(product, { id: 'x', label: 'x' })).toBe(product.price);
    expect(variantMrp(product, { id: 'x', label: 'x' })).toBe(product.mrp);
  });

  it('includes price deltas on at least a few variants so variant pricing matters', () => {
    const withDelta = PRODUCTS.flatMap((product) => product.variants).filter(
      (variant) => (variant.priceDelta ?? 0) > 0,
    );
    expect(withDelta.length).toBeGreaterThanOrEqual(4);
  });
});

describe('PRICE_BANDS', () => {
  const band = (value: string) => PRICE_BANDS.find((entry) => entry.value === value)!;

  it('matches each price band at its boundaries', () => {
    const under500 = band('under-500');
    expect(under500.matches(199)).toBe(true);
    expect(under500.matches(499)).toBe(true);
    expect(under500.matches(500)).toBe(false);

    const mid = band('500-799');
    expect(mid.matches(500)).toBe(true);
    expect(mid.matches(799)).toBe(true);
    expect(mid.matches(499)).toBe(false);
    expect(mid.matches(800)).toBe(false);

    const upperMid = band('800-1199');
    expect(upperMid.matches(800)).toBe(true);
    expect(upperMid.matches(1099)).toBe(true);
    expect(upperMid.matches(1199)).toBe(true);
    expect(upperMid.matches(1200)).toBe(false);

    const plus = band('1200-plus');
    expect(plus.matches(1200)).toBe(true);
    expect(plus.matches(1499)).toBe(true);
    expect(plus.matches(1199)).toBe(false);

    expect(band('all').matches(1)).toBe(true);
    expect(band('all').matches(999999)).toBe(true);
  });

  it('uses Indian-formatted labels', () => {
    const labels = PRICE_BANDS.map((entry) => entry.label);
    expect(labels).toContain('₹500 – ₹799');
    expect(labels).toContain('₹800 – ₹1,199');
    expect(labels).toContain('₹1,200 & above');
  });
});

describe('matchesSearch', () => {
  const candle = getProduct('dhoop-chhaon-candle')!;

  it('matches empty queries and whitespace', () => {
    expect(matchesSearch(candle, '')).toBe(true);
    expect(matchesSearch(candle, '   ')).toBe(true);
  });

  it('searches name, brand, category, description, tag and variant labels', () => {
    expect(matchesSearch(candle, 'dhoop')).toBe(true);
    expect(matchesSearch(candle, 'NIMBU STUDIO')).toBe(true);
    expect(matchesSearch(candle, 'home')).toBe(true);
    expect(matchesSearch(candle, 'soy candle')).toBe(true);
    expect(matchesSearch(candle, 'bestseller')).toBe(true);
    expect(matchesSearch(candle, 'sandalwood')).toBe(true);
  });

  it('requires every token to match', () => {
    expect(matchesSearch(candle, 'nimbu fig')).toBe(true);
    expect(matchesSearch(candle, 'nimbu kettle')).toBe(false);
  });

  it('returns false for gibberish', () => {
    expect(matchesSearch(candle, 'zzzzz')).toBe(false);
  });
});

describe('filterAndSortProducts', () => {
  it('returns the full curated catalogue for default filters', () => {
    const result = filterAndSortProducts(PRODUCTS, DEFAULT_FILTERS);
    expect(result.map((product) => product.id)).toEqual(PRODUCTS.map((product) => product.id));
  });

  it('never mutates the input array', () => {
    const snapshot = [...PRODUCTS];
    const sorted = filterAndSortProducts(PRODUCTS, filters({ sort: 'price-asc' }));
    expect(sorted).not.toBe(PRODUCTS);
    expect(PRODUCTS).toEqual(snapshot);
  });

  it('sorts by price low to high', () => {
    const result = filterAndSortProducts(PRODUCTS, filters({ sort: 'price-asc' }));
    const prices = result.map((product) => product.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    expect(result[0].price).toBe(199);
    expect(result[result.length - 1].price).toBe(1499);
  });

  it('sorts by price high to low', () => {
    const result = filterAndSortProducts(PRODUCTS, filters({ sort: 'price-desc' }));
    const prices = result.map((product) => product.price);
    expect(prices).toEqual([...prices].sort((a, b) => b - a));
    expect(result[0].price).toBe(1499);
    expect(result[result.length - 1].price).toBe(199);
  });

  it('sorts by biggest discount percentage', () => {
    const result = filterAndSortProducts(PRODUCTS, filters({ sort: 'discount' }));
    const percents = result.map((product) => discountPercent(product.price, product.mrp));
    for (let index = 1; index < percents.length; index += 1) {
      expect(percents[index - 1]).toBeGreaterThanOrEqual(percents[index]);
    }
    expect(result).toHaveLength(PRODUCTS.length);
  });

  it('filters by category', () => {
    const desk = filterAndSortProducts(PRODUCTS, filters({ category: 'Desk' }));
    expect(desk.length).toBeGreaterThan(0);
    expect(desk.every((product) => product.category === 'Desk')).toBe(true);

    const selfCare = filterAndSortProducts(PRODUCTS, filters({ category: 'Self Care' }));
    expect(selfCare.length).toBeGreaterThan(0);
    expect(selfCare.every((product) => product.category === 'Self Care')).toBe(true);
  });

  it('filters by price band', () => {
    const under500 = filterAndSortProducts(PRODUCTS, filters({ priceBand: 'under-500' }));
    expect(under500.length).toBeGreaterThan(0);
    expect(under500.every((product) => product.price < 500)).toBe(true);
    expect(under500.some((product) => product.id === 'eureka-sticky-notes')).toBe(true);

    const premium = filterAndSortProducts(PRODUCTS, filters({ priceBand: '1200-plus' }));
    expect(premium.length).toBeGreaterThan(0);
    expect(premium.every((product) => product.price >= 1200)).toBe(true);
    expect(premium.some((product) => product.id === 'sardi-special-knit-throw')).toBe(true);
  });

  it('combines filters, search and sorting', () => {
    const result = filterAndSortProducts(
      PRODUCTS,
      filters({ search: 'tea', category: 'Kitchen', sort: 'price-desc', priceBand: '500-799' }),
    );
    // "Kadak Chai Kettle" is ₹1,499 (outside the band); the bowl/cup sets are not tea.
    result.forEach((product: Product) => {
      expect(product.category).toBe('Kitchen');
      expect(product.price).toBeGreaterThanOrEqual(500);
      expect(product.price).toBeLessThan(800);
    });
    expect(result.every((product) => matchesSearch(product, 'tea'))).toBe(true);
  });

  it('returns an empty list when nothing matches', () => {
    expect(filterAndSortProducts(PRODUCTS, filters({ search: 'zzzzz' }))).toEqual([]);
    expect(
      filterAndSortProducts(PRODUCTS, filters({ category: 'Desk', priceBand: '1200-plus' })),
    ).toEqual([]);
  });

  it('every product is reachable by its own name search', () => {
    for (const product of PRODUCTS) {
      const result = filterAndSortProducts(PRODUCTS, filters({ search: product.name }));
      expect(result.map((entry) => entry.id)).toContain(product.id);
    }
  });

  it('exposes sort options including both price directions and discount', () => {
    const values = SORT_OPTIONS.map((option) => option.value);
    expect(values).toEqual(['featured', 'price-asc', 'price-desc', 'discount']);
  });
});

describe('countActiveFilters', () => {
  it('counts nothing for defaults', () => {
    expect(countActiveFilters(DEFAULT_FILTERS)).toBe(0);
  });

  it('counts every non-default control', () => {
    expect(
      countActiveFilters({
        search: 'candle',
        category: 'Home',
        priceBand: '500-799',
        sort: 'price-asc',
      }),
    ).toBe(4);
    expect(countActiveFilters(filters({ search: '   ' }))).toBe(0);
    expect(countActiveFilters(filters({ sort: 'discount' }))).toBe(1);
    expect(countActiveFilters(filters({ category: 'Kitchen' }))).toBe(1);
    expect(countActiveFilters(filters({ priceBand: 'under-500' }))).toBe(1);
  });
});
