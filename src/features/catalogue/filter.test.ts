import { describe, expect, it } from 'vitest';
import type { ProductSummary } from '@/db/repositories/catalogue';
import {
  buildCatalogueHref,
  filterAndSortProducts,
  formatResultCount,
  getActiveFilterChips,
  hasActiveFilters,
  matchesSearch,
  normalizeSort,
  parseCatalogueCriteria,
  type CatalogueCriteria,
} from './filter';

const PRODUCTS: ProductSummary[] = [
  {
    id: 1,
    slug: 'tailored-linen-shirt',
    name: 'Tailored Linen Shirt',
    description: 'Linen shirt.',
    priceMinor: 2400,
    categoryId: 1,
    categoryName: 'Women',
    categorySlug: 'women',
    isFeatured: true,
    displayOrder: 1,
    image: null,
    inStock: true,
    totalStock: 4,
  },
  {
    id: 2,
    slug: 'classic-crew-tee',
    name: 'Classic Crew Tee',
    description: 'Cotton tee.',
    priceMinor: 1800,
    categoryId: 2,
    categoryName: 'Men',
    categorySlug: 'men',
    isFeatured: false,
    displayOrder: 2,
    image: null,
    inStock: true,
    totalStock: 3,
  },
  {
    id: 3,
    slug: 'essential-cotton-tee',
    name: 'Essential Cotton Tee',
    description: 'Cotton tee.',
    priceMinor: 1800,
    categoryId: 2,
    categoryName: 'Men',
    categorySlug: 'men',
    isFeatured: true,
    displayOrder: 3,
    image: null,
    inStock: false,
    totalStock: 0,
  },
  {
    id: 4,
    slug: 'relaxed-oxford-shirt',
    name: 'Relaxed Oxford Shirt',
    description: 'Oxford shirt.',
    priceMinor: 2600,
    categoryId: 2,
    categoryName: 'Men',
    categorySlug: 'men',
    isFeatured: false,
    displayOrder: 4,
    image: null,
    inStock: true,
    totalStock: 2,
  },
  {
    id: 5,
    slug: 'literal-star-tee',
    name: 'Star.* Tee',
    description: 'Literal special characters in the name.',
    priceMinor: 1800,
    categoryId: 2,
    categoryName: 'Men',
    categorySlug: 'men',
    isFeatured: false,
    displayOrder: 5,
    image: null,
    inStock: true,
    totalStock: 1,
  },
];

const CATEGORIES = [
  { slug: 'women', name: 'Women' },
  { slug: 'men', name: 'Men' },
  { slug: 'accessories', name: 'Accessories' },
];

const COLLECTIONS = [
  { slug: 'new-season-essentials', name: 'New Season Essentials' },
  { slug: 'weekend-edit', name: 'Weekend Edit' },
];

describe('parseCatalogueCriteria', () => {
  it('uses safe defaults when parameters are absent', () => {
    expect(parseCatalogueCriteria()).toEqual({
      q: '',
      category: '',
      collection: '',
      sort: 'recommended',
    });
    expect(parseCatalogueCriteria(new URLSearchParams())).toEqual({
      q: '',
      category: '',
      collection: '',
      sort: 'recommended',
    });
  });

  it('trims q, takes the first value of repeated parameters, and falls back for invalid sort', () => {
    expect(
      parseCatalogueCriteria(
        new URLSearchParams(
          'q=%20%20Linen%20Shirt%20&category=women&collection=weekend-edit&sort=price-desc',
        ),
      ),
    ).toEqual({
      q: 'Linen Shirt',
      category: 'women',
      collection: 'weekend-edit',
      sort: 'price-desc',
    });

    expect(
      parseCatalogueCriteria({
        q: ['  First Term ', 'second term'],
        category: ['men', 'women'],
        collection: ['weekend-edit'],
        sort: 'not-a-sort',
      }),
    ).toEqual({
      q: 'First Term',
      category: 'men',
      collection: 'weekend-edit',
      sort: 'recommended',
    });

    expect(
      parseCatalogueCriteria({
        q: '   ',
        category: undefined,
        collection: null as unknown as undefined,
        sort: '',
      }),
    ).toEqual({
      q: '',
      category: '',
      collection: '',
      sort: 'recommended',
    });
  });

  it('normalizes only the three supported sort keys', () => {
    expect(normalizeSort('recommended')).toBe('recommended');
    expect(normalizeSort('price-asc')).toBe('price-asc');
    expect(normalizeSort('price-desc')).toBe('price-desc');
    expect(normalizeSort('PRICE-ASC')).toBe('recommended');
    expect(normalizeSort(undefined)).toBe('recommended');
    expect(normalizeSort(['price-desc'])).toBe('recommended');
  });
});

describe('literal, case-insensitive search', () => {
  it('matches trimmed case-insensitive substrings of the product name', () => {
    expect(matchesSearch('Tailored Linen Shirt', '  linen ')).toBe(true);
    expect(matchesSearch('Tailored Linen Shirt', 'SHIRT')).toBe(true);
    expect(matchesSearch('Relaxed Oxford Shirt', 'shirt')).toBe(true);
    expect(matchesSearch('Tailored Linen Shirt', 'trousers')).toBe(false);
    expect(matchesSearch('Tailored Linen Shirt', '   ')).toBe(true);
    expect(matchesSearch('Tailored Linen Shirt', '')).toBe(true);
  });

  it('treats regular-expression and SQL-like characters as literal text', () => {
    expect(matchesSearch('Star.* Tee', '.*')).toBe(true);
    expect(matchesSearch('Star Tee', '.*')).toBe(false);
    expect(matchesSearch('Star Tee', 'r.*t')).toBe(false);
    expect(matchesSearch("Women's Linen Shirt", "'")).toBe(true);
    expect(matchesSearch('Linen Shirt', '100%')).toBe(false);
    expect(matchesSearch('100% Linen Shirt', '100%')).toBe(true);
  });
});

describe('filterAndSortProducts', () => {
  const base: CatalogueCriteria = {
    q: '',
    category: '',
    collection: '',
    sort: 'recommended',
  };

  it('returns every product in recommended order by default', () => {
    expect(filterAndSortProducts(PRODUCTS, base).map((product) => product.id)).toEqual([
      1, 2, 3, 4, 5,
    ]);
  });

  it('filters by one exact category slug and returns zero for unknown categories', () => {
    expect(
      filterAndSortProducts(PRODUCTS, { ...base, category: 'men' }).map((product) => product.slug),
    ).toEqual([
      'classic-crew-tee',
      'essential-cotton-tee',
      'relaxed-oxford-shirt',
      'literal-star-tee',
    ]);
    expect(filterAndSortProducts(PRODUCTS, { ...base, category: 'unknown' })).toEqual([]);
    expect(filterAndSortProducts(PRODUCTS, { ...base, category: 'Men' })).toEqual([]);
  });

  it('filters by collection membership when a collection is active', () => {
    const scope = { collectionProductIds: new Set([2, 4]) };
    expect(
      filterAndSortProducts(PRODUCTS, { ...base, collection: 'weekend-edit' }, scope).map(
        (product) => product.id,
      ),
    ).toEqual([2, 4]);
    expect(
      filterAndSortProducts(
        PRODUCTS,
        { ...base, collection: 'unknown' },
        {
          collectionProductIds: new Set(),
        },
      ),
    ).toEqual([]);
    expect(filterAndSortProducts(PRODUCTS, { ...base, collection: 'weekend-edit' })).toEqual([]);
    expect(filterAndSortProducts(PRODUCTS, base, scope)).toHaveLength(PRODUCTS.length);
  });

  it('combines search, category, collection scope, and price sorting', () => {
    const result = filterAndSortProducts(
      PRODUCTS,
      { q: 'tee', category: 'men', collection: 'weekend-edit', sort: 'price-asc' },
      { collectionProductIds: [2, 3, 5] },
    );
    expect(result.map((product) => product.slug)).toEqual([
      'classic-crew-tee',
      'essential-cotton-tee',
      'literal-star-tee',
    ]);
  });

  it('sorts recommended by display order with a case-insensitive name tie-break', () => {
    const tieProducts: ProductSummary[] = [
      { ...PRODUCTS[0]!, id: 11, slug: 'zebra', name: 'zebra shirt', displayOrder: 1 },
      { ...PRODUCTS[0]!, id: 12, slug: 'alpha', name: 'Alpha shirt', displayOrder: 1 },
      { ...PRODUCTS[0]!, id: 13, slug: 'first', name: 'First shirt', displayOrder: 0 },
      { ...PRODUCTS[0]!, id: 14, slug: 'beta', name: 'beta shirt', displayOrder: 1 },
    ];
    expect(
      filterAndSortProducts(tieProducts, { ...base, sort: 'recommended' }).map(
        (product) => product.slug,
      ),
    ).toEqual(['first', 'alpha', 'beta', 'zebra']);
  });

  it('sorts price ascending and descending with a name A-Z tie-break', () => {
    const ascending = filterAndSortProducts(PRODUCTS, { ...base, sort: 'price-asc' });
    expect(ascending.map((product) => product.slug)).toEqual([
      'classic-crew-tee',
      'essential-cotton-tee',
      'literal-star-tee',
      'tailored-linen-shirt',
      'relaxed-oxford-shirt',
    ]);

    const descending = filterAndSortProducts(PRODUCTS, { ...base, sort: 'price-desc' });
    expect(descending.map((product) => product.slug)).toEqual([
      'relaxed-oxford-shirt',
      'tailored-linen-shirt',
      'classic-crew-tee',
      'essential-cotton-tee',
      'literal-star-tee',
    ]);
  });

  it('does not mutate the input array', () => {
    const original = [...PRODUCTS];
    const result = filterAndSortProducts(PRODUCTS, { ...base, sort: 'price-desc' });
    expect(PRODUCTS).toEqual(original);
    expect(result).not.toBe(PRODUCTS);
  });
});

describe('catalogue URLs and active filter metadata', () => {
  const criteria: CatalogueCriteria = {
    q: '  linen shirt ',
    category: 'women',
    collection: 'weekend-edit',
    sort: 'price-asc',
  };

  it('builds canonical catalogue hrefs from active criteria', () => {
    expect(buildCatalogueHref({ q: '', category: '', collection: '', sort: 'recommended' })).toBe(
      '/catalogue',
    );
    const href = buildCatalogueHref(criteria);
    expect(href.startsWith('/catalogue?')).toBe(true);
    const params = new URLSearchParams(href.split('?')[1]);
    expect(params.get('q')).toBe('linen shirt');
    expect(params.get('category')).toBe('women');
    expect(params.get('collection')).toBe('weekend-edit');
    expect(params.get('sort')).toBe('price-asc');

    expect(buildCatalogueHref({ ...criteria, sort: 'price-desc' })).toContain('sort=price-desc');
    expect(buildCatalogueHref({ ...criteria, sort: 'recommended' })).not.toContain('sort=');
    expect(
      buildCatalogueHref({
        q: 'red & blue / 100%',
        category: '',
        collection: '',
        sort: 'recommended',
      }),
    ).toBe('/catalogue?q=red+%26+blue+%2F+100%25');
  });

  it('describes active chips and removal links that preserve the other criteria and sort', () => {
    const { chips, clearAllHref } = getActiveFilterChips(criteria, {
      categories: CATEGORIES,
      collections: COLLECTIONS,
    });

    expect(chips.map((chip) => [chip.key, chip.label, chip.value])).toEqual([
      ['q', 'Search', '"linen shirt"'],
      ['category', 'Category', 'Women'],
      ['collection', 'Collection', 'Weekend Edit'],
    ]);
    expect(chips[0]!.ariaLabel).toBe('Remove search filter: "linen shirt"');
    expect(chips[1]!.ariaLabel).toBe('Remove category filter: Women');
    expect(chips[2]!.ariaLabel).toBe('Remove collection filter: Weekend Edit');

    const paramsAfterRemovingCategory = new URLSearchParams(chips[1]!.removeHref.split('?')[1]);
    expect(paramsAfterRemovingCategory.get('q')).toBe('linen shirt');
    expect(paramsAfterRemovingCategory.get('collection')).toBe('weekend-edit');
    expect(paramsAfterRemovingCategory.get('sort')).toBe('price-asc');
    expect(paramsAfterRemovingCategory.has('category')).toBe(false);

    const paramsAfterRemovingSearch = new URLSearchParams(chips[0]!.removeHref.split('?')[1]);
    expect(paramsAfterRemovingSearch.has('q')).toBe(false);
    expect(paramsAfterRemovingSearch.get('category')).toBe('women');
    expect(paramsAfterRemovingSearch.get('collection')).toBe('weekend-edit');
    expect(paramsAfterRemovingSearch.get('sort')).toBe('price-asc');

    expect(clearAllHref).toBe('/catalogue');
  });

  it('keeps unknown category and collection slugs visible as removable chips', () => {
    const { chips } = getActiveFilterChips(
      {
        q: '',
        category: 'missing-category',
        collection: 'missing-collection',
        sort: 'recommended',
      },
      { categories: CATEGORIES, collections: COLLECTIONS },
    );
    expect(chips.map((chip) => chip.value)).toEqual(['Unknown category', 'Unknown collection']);
    expect(chips[0]!.ariaLabel).toBe('Remove category filter: Unknown category');
    expect(chips[1]!.removeHref).toBe('/catalogue?category=missing-category');
  });

  it('shows no chips or clear link when only sorting is active', () => {
    const { chips, clearAllHref } = getActiveFilterChips(
      { q: '   ', category: '', collection: '', sort: 'price-desc' },
      { categories: CATEGORIES, collections: COLLECTIONS },
    );
    expect(chips).toEqual([]);
    expect(clearAllHref).toBeNull();
    expect(hasActiveFilters({ q: '', category: '', collection: '', sort: 'price-desc' })).toBe(
      false,
    );
    expect(hasActiveFilters({ q: 'x', category: '', collection: '', sort: 'recommended' })).toBe(
      true,
    );
    expect(
      hasActiveFilters({ q: '', category: 'women', collection: '', sort: 'recommended' }),
    ).toBe(true);
    expect(
      hasActiveFilters({ q: '', category: '', collection: 'weekend-edit', sort: 'recommended' }),
    ).toBe(true);
  });

  it('formats pluralized result counts', () => {
    expect(formatResultCount(0)).toBe('0 products');
    expect(formatResultCount(1)).toBe('1 product');
    expect(formatResultCount(2)).toBe('2 products');
    expect(formatResultCount(16)).toBe('16 products');
    expect(formatResultCount(-2)).toBe('0 products');
  });
});
