import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  getActiveCategories,
  getAllCollections,
  getCatalogueProducts,
  getCollectionBySlug,
  getCollectionProductIds,
  getFeaturedProducts,
  getLatestCollections,
  getProductBySlug,
} from '@/db/repositories/catalogue';
import { seedDatabase } from '@/db/seed';
import { createTestDatabase, type TestDatabase } from '../setup/test-db';
import {
  createCategory,
  createCollection,
  createCollectionProduct,
  createProduct,
  createProductImage,
  createVariant,
} from '../factories/catalogue';

let testDb: TestDatabase;

beforeEach(() => {
  testDb = createTestDatabase();
  seedDatabase(testDb.connection);
});

afterEach(() => {
  testDb.cleanup();
});

describe('catalogue repository', () => {
  it('lists only active categories ordered by display order then name', () => {
    const seeded = getActiveCategories(testDb.connection);
    expect(seeded.map((category) => category.slug)).toEqual([
      'women',
      'men',
      'accessories',
      'footwear',
    ]);
    expect(seeded.map((category) => category.name)).toEqual([
      'Women',
      'Men',
      'Accessories',
      'Footwear',
    ]);
    expect(seeded[0]).toMatchObject({
      slug: 'women',
      displayOrder: 1,
      description: expect.any(String),
    });

    // Empty categories are inactive and excluded even at the top display order.
    createCategory(testDb.connection, {
      slug: 'empty-first',
      name: 'Empty First',
      displayOrder: 0,
    });
    expect(getActiveCategories(testDb.connection).map((category) => category.slug)).toEqual([
      'women',
      'men',
      'accessories',
      'footwear',
    ]);
  });

  it('orders active categories with a name tie-break on equal display order', () => {
    const db = createTestDatabase();
    try {
      const zeta = createCategory(db.connection, {
        slug: 'zeta',
        name: 'Zeta',
        displayOrder: 1,
      });
      const alpha = createCategory(db.connection, {
        slug: 'alpha',
        name: 'Alpha',
        displayOrder: 1,
      });
      const beta = createCategory(db.connection, {
        slug: 'beta',
        name: 'Beta',
        displayOrder: 2,
      });
      createProduct(db.connection, { categoryId: zeta.id });
      createProduct(db.connection, { categoryId: alpha.id });
      createProduct(db.connection, { categoryId: beta.id });

      expect(getActiveCategories(db.connection).map((category) => category.slug)).toEqual([
        'alpha',
        'zeta',
        'beta',
      ]);
    } finally {
      db.cleanup();
    }
  });

  it('returns newest active collections first with limit support', () => {
    const all = getLatestCollections(testDb.connection);
    expect(all.map((collection) => collection.slug)).toEqual([
      'new-season-essentials',
      'weekend-edit',
      'timeless-basics',
    ]);
    expect(all).toHaveLength(3);
    expect(all[0]).toMatchObject({
      name: 'New Season Essentials',
      previewImagePath: '/images/collections/new-season-essentials.webp',
    });

    expect(getLatestCollections(testDb.connection, 2).map((collection) => collection.slug)).toEqual(
      ['new-season-essentials', 'weekend-edit'],
    );
    expect(getLatestCollections(testDb.connection, 0)).toEqual([]);
    expect(getLatestCollections(testDb.connection, -3)).toEqual([]);

    // A newer collection without products is inactive; an active newer one wins.
    createCollection(testDb.connection, {
      slug: 'empty-newer',
      name: 'Empty Newer',
      createdAt: '2026-12-19T09:00:00.000Z',
    });
    expect(getLatestCollections(testDb.connection).map((collection) => collection.slug)).toEqual([
      'new-season-essentials',
      'weekend-edit',
      'timeless-basics',
    ]);

    const active = createCollection(testDb.connection, {
      slug: 'active-newest',
      name: 'Active Newest',
      createdAt: '2026-12-19T09:00:00.000Z',
    });
    const product = createProduct(testDb.connection);
    createCollectionProduct(testDb.connection, active.id, product.id, 0);

    expect(getLatestCollections(testDb.connection).map((collection) => collection.slug)).toEqual([
      'active-newest',
      'new-season-essentials',
      'weekend-edit',
    ]);
  });

  it('breaks equal collection timestamps by descending id', () => {
    const db = createTestDatabase();
    try {
      const first = createCollection(db.connection, {
        slug: 'first',
        createdAt: '2026-12-19T09:00:00.000Z',
      });
      const second = createCollection(db.connection, {
        slug: 'second',
        createdAt: '2026-12-19T09:00:00.000Z',
      });
      const product = createProduct(db.connection);
      createCollectionProduct(db.connection, first.id, product.id, 0);
      createCollectionProduct(db.connection, second.id, product.id, 0);

      expect(getLatestCollections(db.connection, 2).map((c) => c.slug)).toEqual([
        'second',
        'first',
      ]);
    } finally {
      db.cleanup();
    }
  });

  it('returns featured products in display order and clamps the limit to eight', () => {
    const seeded = getFeaturedProducts(testDb.connection);
    expect(seeded.length).toBeGreaterThan(0);
    expect(seeded.length).toBeLessThanOrEqual(8);
    expect(seeded.every((product) => product.isFeatured)).toBe(true);
    expect(seeded.map((product) => product.slug)).toEqual([
      'tailored-linen-shirt',
      'essential-cotton-tee',
      'relaxed-fit-organic-cotton-overshirt',
      'relaxed-oxford-shirt',
      'quilted-field-jacket',
      'leather-loafers',
    ]);
    expect(seeded.map((product) => product.displayOrder)).toEqual(
      [...seeded.map((product) => product.displayOrder)].sort((a, b) => a - b),
    );
    expect(getFeaturedProducts(testDb.connection, 2).map((product) => product.slug)).toEqual([
      'tailored-linen-shirt',
      'essential-cotton-tee',
    ]);

    const db = createTestDatabase();
    try {
      const category = createCategory(db.connection);
      for (let index = 0; index < 10; index += 1) {
        createProduct(db.connection, {
          slug: `featured-${index}`,
          name: `Featured ${String(index).padStart(2, '0')}`,
          categoryId: category.id,
          isFeatured: true,
          displayOrder: index + 1,
        });
      }
      createProduct(db.connection, {
        slug: 'not-featured',
        categoryId: category.id,
        isFeatured: false,
        displayOrder: 0,
      });

      expect(getFeaturedProducts(db.connection, 50)).toHaveLength(8);
      expect(getFeaturedProducts(db.connection).map((p) => p.slug)).toEqual([
        'featured-0',
        'featured-1',
        'featured-2',
        'featured-3',
        'featured-4',
        'featured-5',
        'featured-6',
        'featured-7',
      ]);
      expect(getFeaturedProducts(db.connection, 0)).toEqual([]);
    } finally {
      db.cleanup();
    }
  });

  it('loads catalogue summaries with category, main image, and live stock', () => {
    const products = getCatalogueProducts(testDb.connection);
    expect(products).toHaveLength(16);
    expect(products.map((product) => product.displayOrder)).toEqual(
      Array.from({ length: 16 }, (_, index) => index + 1),
    );

    const shirt = products.find((product) => product.slug === 'tailored-linen-shirt');
    expect(shirt).toMatchObject({
      name: 'Tailored Linen Shirt',
      priceMinor: 2400,
      categorySlug: 'women',
      categoryName: 'Women',
      isFeatured: true,
      inStock: true,
      totalStock: 20,
      image: {
        path: '/images/products/tailored-linen-shirt.webp',
        altText: 'Ecru tailored linen shirt shown from the front',
        width: 800,
        height: 1000,
      },
    });

    const scarf = products.find((product) => product.slug === 'heritage-knit-scarf');
    expect(scarf).toMatchObject({
      categoryName: 'Accessories',
      priceMinor: 1200,
      inStock: false,
      totalStock: 0,
    });

    const tees = products.filter((product) =>
      ['classic-crew-tee', 'essential-cotton-tee'].includes(product.slug),
    );
    expect(tees.map((tee) => tee.priceMinor)).toEqual([1800, 1800]);
    expect(products.filter((product) => product.isFeatured).length).toBeLessThanOrEqual(8);
  });

  it('reflects variant stock changes and missing images in summaries', () => {
    const db = createTestDatabase();
    try {
      const product = createProduct(db.connection, {
        slug: 'stock-probe',
        name: 'Stock Probe',
        priceMinor: 1000,
        displayOrder: 1,
      });
      const image = createProductImage(db.connection, product.id, {
        path: '/images/products/stock-probe.webp',
        altText: 'Stock probe main image',
        position: 0,
      });
      createProductImage(db.connection, product.id, {
        path: '/images/products/stock-probe-back.webp',
        altText: 'Stock probe back image',
        position: 1,
      });
      createVariant(db.connection, product.id, { size: 'S', colour: 'Black', stock: 0 });
      createVariant(db.connection, product.id, { size: 'M', colour: 'Black', stock: 2 });

      let summary = getCatalogueProducts(db.connection).find((p) => p.slug === 'stock-probe');
      expect(summary).toMatchObject({
        inStock: true,
        totalStock: 2,
        image: { path: image.path, altText: image.altText },
      });

      db.connection.sqlite
        .prepare('UPDATE product_variants SET stock = 0 WHERE product_id = ?')
        .run(product.id);
      summary = getCatalogueProducts(db.connection).find((p) => p.slug === 'stock-probe');
      expect(summary).toMatchObject({ inStock: false, totalStock: 0 });

      const imageless = createProduct(db.connection, { slug: 'no-image', name: 'No Image' });
      const imagelessSummary = getCatalogueProducts(db.connection).find(
        (p) => p.id === imageless.id,
      );
      expect(imagelessSummary).toMatchObject({ image: null, inStock: false, totalStock: 0 });
    } finally {
      db.cleanup();
    }
  });

  it('loads full product detail with ordered images and variants, returning null for unknown slugs', () => {
    const detail = getProductBySlug(testDb.connection, 'tailored-linen-shirt');
    expect(detail).not.toBeNull();
    expect(detail?.name).toBe('Tailored Linen Shirt');
    expect(detail?.categorySlug).toBe('women');
    expect(detail?.categoryName).toBe('Women');
    expect(detail?.priceMinor).toBe(2400);
    expect(detail?.description.length).toBeGreaterThan(40);
    expect(detail?.images.map((image) => image.position)).toEqual([0, 1, 2]);
    expect(detail?.images.map((image) => image.path)).toEqual([
      '/images/products/tailored-linen-shirt.webp',
      '/images/products/tailored-linen-shirt-detail.webp',
      '/images/products/tailored-linen-shirt-back.webp',
    ]);
    expect(detail?.image?.path).toBe('/images/products/tailored-linen-shirt.webp');
    expect(detail?.variants).toHaveLength(8);
    expect(detail?.variants.map((variant) => variant.size)).toEqual(
      expect.arrayContaining(['S', 'M', 'L', 'XL']),
    );
    expect(detail?.variants).toContainEqual(
      expect.objectContaining({ size: 'M', colour: 'Ecru', stock: 6 }),
    );
    expect(detail?.inStock).toBe(true);
    expect(detail?.totalStock).toBe(20);

    expect(getProductBySlug(testDb.connection, 'missing-product')).toBeNull();
    expect(getProductBySlug(testDb.connection, "x' OR 1=1 --")).toBeNull();
    expect(getProductBySlug(testDb.connection, '')).toBeNull();
  });

  it('loads all collections and resolves a collection by slug for the catalogue scope', () => {
    const collections = getAllCollections(testDb.connection);
    expect(collections.map((collection) => collection.slug)).toEqual([
      'new-season-essentials',
      'timeless-basics',
      'weekend-edit',
    ]);
    expect(collections.map((collection) => collection.name)).toEqual([
      'New Season Essentials',
      'Timeless Basics',
      'Weekend Edit',
    ]);

    const weekend = getCollectionBySlug(testDb.connection, 'weekend-edit');
    expect(weekend).toMatchObject({
      slug: 'weekend-edit',
      name: 'Weekend Edit',
      description: expect.any(String),
      previewImagePath: '/images/collections/weekend-edit.webp',
    });
    expect(getCollectionBySlug(testDb.connection, 'missing-collection')).toBeNull();
    expect(getCollectionBySlug(testDb.connection, '')).toBeNull();
    expect(getCollectionBySlug(testDb.connection, '   ')).toBeNull();

    createCollection(testDb.connection, {
      slug: 'archive-picks',
      name: 'Archive Picks',
    });
    expect(getAllCollections(testDb.connection).map((collection) => collection.slug)).toEqual([
      'archive-picks',
      'new-season-essentials',
      'timeless-basics',
      'weekend-edit',
    ]);
  });

  it('returns collection product ids in membership order and an empty scope for unknown collections', () => {
    const weekend = getCollectionBySlug(testDb.connection, 'weekend-edit');
    expect(weekend).not.toBeNull();
    const ids = getCollectionProductIds(testDb.connection, weekend!.id);
    const slugById = new Map(
      getCatalogueProducts(testDb.connection).map((product) => [product.id, product.slug]),
    );
    const slugs = ids.map((id) => slugById.get(id));
    expect(slugs).toEqual([
      'tailored-linen-shirt',
      'relaxed-oxford-shirt',
      'brushed-cotton-chinos',
      'canvas-sneakers',
      'everyday-leather-belt',
    ]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(getCollectionProductIds(testDb.connection, 999999)).toEqual([]);
  });

  it('returns empty detail collections gracefully for a product without images or variants', () => {
    const product = createProduct(testDb.connection, {
      slug: 'bare-product',
      name: 'Bare Product',
    });
    const detail = getProductBySlug(testDb.connection, 'bare-product');
    expect(detail).toMatchObject({
      id: product.id,
      slug: 'bare-product',
      images: [],
      variants: [],
      image: null,
      inStock: false,
      totalStock: 0,
    });
  });
});
