import type { ProductSummary } from '@/db/repositories/catalogue';

export const CATALOGUE_SORTS = ['recommended', 'price-asc', 'price-desc'] as const;
export type CatalogueSort = (typeof CATALOGUE_SORTS)[number];

export interface CatalogueCriteria {
  q: string;
  category: string;
  collection: string;
  sort: CatalogueSort;
}

export type RawCatalogueParams =
  URLSearchParams | Record<string, string | string[] | null | undefined>;

export interface CatalogueLookupItem {
  slug: string;
  name: string;
}

export interface ActiveFilterChip {
  key: 'q' | 'category' | 'collection';
  label: string;
  value: string;
  removeHref: string;
  ariaLabel: string;
}

export interface ActiveFilters {
  chips: ActiveFilterChip[];
  clearAllHref: string | null;
}

export interface FilterLookups {
  categories?: readonly CatalogueLookupItem[];
  collections?: readonly CatalogueLookupItem[];
}

export interface CatalogueProductFilterOptions {
  collectionProductIds?: ReadonlySet<number> | readonly number[] | null;
}

export function normalizeSort(value: unknown): CatalogueSort {
  return typeof value === 'string' && (CATALOGUE_SORTS as readonly string[]).includes(value)
    ? (value as CatalogueSort)
    : 'recommended';
}

function firstParam(input: RawCatalogueParams | undefined, key: string): string {
  if (!input) return '';
  if (input instanceof URLSearchParams) {
    return input.get(key) ?? '';
  }
  const value = input[key];
  if (Array.isArray(value)) {
    return typeof value[0] === 'string' ? value[0] : '';
  }
  return typeof value === 'string' ? value : '';
}

export function parseCatalogueCriteria(input?: RawCatalogueParams): CatalogueCriteria {
  return {
    q: firstParam(input, 'q').trim(),
    category: firstParam(input, 'category'),
    collection: firstParam(input, 'collection'),
    sort: normalizeSort(firstParam(input, 'sort')),
  };
}

export function matchesSearch(productName: string, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (needle === '') return true;
  return productName.toLowerCase().includes(needle);
}

function compareNames(left: string, right: string): number {
  const a = left.toLowerCase();
  const b = right.toLowerCase();
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function compareProducts(sort: CatalogueSort) {
  return (left: ProductSummary, right: ProductSummary): number => {
    if (sort === 'price-asc' || sort === 'price-desc') {
      if (left.priceMinor !== right.priceMinor) {
        return sort === 'price-asc'
          ? left.priceMinor - right.priceMinor
          : right.priceMinor - left.priceMinor;
      }
      return compareNames(left.name, right.name) || left.id - right.id;
    }

    if (left.displayOrder !== right.displayOrder) {
      return left.displayOrder - right.displayOrder;
    }
    return compareNames(left.name, right.name) || left.id - right.id;
  };
}

export function filterAndSortProducts(
  products: readonly ProductSummary[],
  criteria: CatalogueCriteria,
  options: CatalogueProductFilterOptions = {},
): ProductSummary[] {
  const query = criteria.q.trim();
  const category = criteria.category;
  const collection = criteria.collection;
  let collectionIds: Set<number> | null = null;
  if (collection !== '') {
    const source = options.collectionProductIds;
    collectionIds = source ? new Set<number>(source) : new Set<number>();
    if (collectionIds.size === 0) return [];
  }

  const filtered = products.filter((product) => {
    if (category !== '' && product.categorySlug !== category) return false;
    if (collectionIds && !collectionIds.has(product.id)) return false;
    if (query !== '' && !matchesSearch(product.name, query)) return false;
    return true;
  });

  return filtered.sort(compareProducts(normalizeSort(criteria.sort)));
}

export function buildCatalogueHref(criteria: Partial<CatalogueCriteria>): string {
  const params = new URLSearchParams();
  const q = (criteria.q ?? '').trim();
  if (q !== '') params.set('q', q);
  if (criteria.category) params.set('category', criteria.category);
  if (criteria.collection) params.set('collection', criteria.collection);
  const sort = normalizeSort(criteria.sort);
  if (sort !== 'recommended') params.set('sort', sort);

  const query = params.toString();
  return query ? `/catalogue?${query}` : '/catalogue';
}

export function hasActiveFilters(criteria: CatalogueCriteria): boolean {
  return criteria.q.trim() !== '' || criteria.category !== '' || criteria.collection !== '';
}

export function getActiveFilterChips(
  criteria: CatalogueCriteria,
  lookups: FilterLookups = {},
): ActiveFilters {
  const chips: ActiveFilterChip[] = [];

  const q = criteria.q.trim();
  if (q !== '') {
    const value = `"${q}"`;
    chips.push({
      key: 'q',
      label: 'Search',
      value,
      removeHref: buildCatalogueHref({ ...criteria, q: '' }),
      ariaLabel: `Remove search filter: ${value}`,
    });
  }

  if (criteria.category !== '') {
    const value =
      lookups.categories?.find((category) => category.slug === criteria.category)?.name ??
      'Unknown category';
    chips.push({
      key: 'category',
      label: 'Category',
      value,
      removeHref: buildCatalogueHref({ ...criteria, category: '' }),
      ariaLabel: `Remove category filter: ${value}`,
    });
  }

  if (criteria.collection !== '') {
    const value =
      lookups.collections?.find((collection) => collection.slug === criteria.collection)?.name ??
      'Unknown collection';
    chips.push({
      key: 'collection',
      label: 'Collection',
      value,
      removeHref: buildCatalogueHref({ ...criteria, collection: '' }),
      ariaLabel: `Remove collection filter: ${value}`,
    });
  }

  return {
    chips,
    clearAllHref: hasActiveFilters(criteria) ? '/catalogue' : null,
  };
}

export function formatResultCount(count: number): string {
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.trunc(count)) : 0;
  return `${safeCount} ${safeCount === 1 ? 'product' : 'products'}`;
}
