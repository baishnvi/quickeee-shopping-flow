import type { Category, PriceBand, Product, SortKey } from '../types';
import { discountPercent } from './format';

export type CategoryFilter = 'All' | Category;

export interface CatalogFilters {
  search: string;
  category: CategoryFilter;
  priceBand: PriceBand;
  sort: SortKey;
}

export const DEFAULT_FILTERS: CatalogFilters = {
  search: '',
  category: 'All',
  priceBand: 'all',
  sort: 'featured',
};

export const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'discount', label: 'Biggest Discount' },
];

export const PRICE_BANDS: Array<{
  value: PriceBand;
  label: string;
  matches: (price: number) => boolean;
}> = [
  { value: 'all', label: 'Any price', matches: () => true },
  { value: 'under-500', label: 'Under ₹500', matches: (price) => price < 500 },
  { value: '500-799', label: '₹500 – ₹799', matches: (price) => price >= 500 && price < 800 },
  { value: '800-1199', label: '₹800 – ₹1,199', matches: (price) => price >= 800 && price < 1200 },
  { value: '1200-plus', label: '₹1,200 & above', matches: (price) => price >= 1200 },
];

export function matchesSearch(product: Product, rawQuery: string): boolean {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return true;
  const haystack = [
    product.name,
    product.brand,
    product.category,
    product.description,
    product.tag,
    ...product.variants.map((variant) => variant.label),
  ]
    .join(' ')
    .toLowerCase();
  return query
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => haystack.includes(token));
}

/** Filter + sort the catalogue. Never mutates the input array. */
export function filterAndSortProducts(products: Product[], filters: CatalogFilters): Product[] {
  const band = PRICE_BANDS.find((entry) => entry.value === filters.priceBand) ?? PRICE_BANDS[0];

  const filtered = products.filter((product) => {
    if (filters.category !== 'All' && product.category !== filters.category) return false;
    if (!band.matches(product.price)) return false;
    return matchesSearch(product, filters.search);
  });

  const sorted = [...filtered];
  switch (filters.sort) {
    case 'price-asc':
      sorted.sort((a, b) => a.price - b.price || a.name.localeCompare(b.name));
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price - a.price || a.name.localeCompare(b.name));
      break;
    case 'discount':
      sorted.sort(
        (a, b) =>
          discountPercent(b.price, b.mrp) - discountPercent(a.price, a.mrp) ||
          a.name.localeCompare(b.name),
      );
      break;
    case 'featured':
    default:
      // Keep the curated merchandise order.
      break;
  }
  return sorted;
}

export function countActiveFilters(filters: CatalogFilters): number {
  let count = 0;
  if (filters.search.trim()) count += 1;
  if (filters.category !== 'All') count += 1;
  if (filters.priceBand !== 'all') count += 1;
  if (filters.sort !== 'featured') count += 1;
  return count;
}
