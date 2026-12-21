import type Database from 'better-sqlite3';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createSchemaDatabase,
  getColumns,
  getForeignKeys,
  hasIndex,
  tableExists,
} from '../support/schema-db';

let db: Database.Database;

const NOW = '2026-12-20T10:00:00.000Z';

function createCategory(slug = 'women'): number {
  const row = db
    .prepare(
      'INSERT INTO categories (slug, name, created_at, updated_at) VALUES (?, ?, ?, ?) RETURNING id',
    )
    .get(slug, slug, NOW, NOW) as { id: number };
  return row.id;
}

function createProduct(
  slug: string,
  categoryId: number,
  overrides: {
    priceMinor?: number;
    isFeatured?: number;
    displayOrder?: number;
  } = {},
): number {
  const result = db
    .prepare(
      'INSERT INTO products (slug, name, description, price_minor, category_id, is_featured, display_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .run(
      slug,
      slug,
      `Description for ${slug}`,
      overrides.priceMinor ?? 2400,
      categoryId,
      overrides.isFeatured ?? 0,
      overrides.displayOrder ?? 0,
      NOW,
      NOW,
    );
  return Number(result.lastInsertRowid);
}

beforeAll(async () => {
  db = await createSchemaDatabase();
});

afterAll(() => {
  db.close();
});

describe('product schema', () => {
  it('creates products with price/featured checks, defaults, restricted category FK, and indexes', () => {
    expect(tableExists(db, 'products')).toBe(true);
    const columns = Object.fromEntries(
      getColumns(db, 'products').map((column) => [column.name, column]),
    );
    expect(Object.keys(columns)).toEqual([
      'id',
      'slug',
      'name',
      'description',
      'price_minor',
      'category_id',
      'is_featured',
      'display_order',
      'created_at',
      'updated_at',
    ]);
    expect(columns.id).toMatchObject({
      type: 'integer',
      notNull: true,
      primaryKeyPosition: 1,
    });
    expect(columns.slug).toMatchObject({ type: 'text', notNull: true });
    expect(columns.name).toMatchObject({ type: 'text', notNull: true });
    expect(columns.description).toMatchObject({ type: 'text', notNull: true });
    expect(columns.price_minor).toMatchObject({ type: 'integer', notNull: true });
    expect(columns.category_id).toMatchObject({ type: 'integer', notNull: true });
    expect(columns.is_featured).toMatchObject({
      type: 'integer',
      notNull: true,
    });
    expect(columns.is_featured?.defaultValue).toMatch(/^(0|false)$/i);
    expect(columns.display_order).toMatchObject({
      type: 'integer',
      notNull: true,
      defaultValue: '0',
    });
    expect(columns.created_at).toMatchObject({ type: 'text', notNull: true });
    expect(columns.updated_at).toMatchObject({ type: 'text', notNull: true });

    expect(getForeignKeys(db, 'products')).toEqual([
      { from: 'category_id', table: 'categories', to: 'id', onDelete: 'RESTRICT' },
    ]);
    expect(hasIndex(db, 'products', ['slug'], true)).toBe(true);
    expect(hasIndex(db, 'products', ['category_id'], false)).toBe(true);
    expect(hasIndex(db, 'products', ['is_featured', 'display_order', 'name'], false)).toBe(true);
    expect(hasIndex(db, 'products', ['display_order', 'name'], false)).toBe(true);

    const categoryId = createCategory('women');
    const insertMinimal = db.prepare(
      'INSERT INTO products (slug, name, description, price_minor, category_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    );
    insertMinimal.run(
      'tailored-linen-shirt',
      'Tailored Linen Shirt',
      'A breathable linen shirt.',
      2400,
      categoryId,
      NOW,
      NOW,
    );
    const defaults = db
      .prepare(
        "SELECT is_featured, display_order FROM products WHERE slug = 'tailored-linen-shirt'",
      )
      .get() as { is_featured: number; display_order: number };
    expect(defaults).toEqual({ is_featured: 0, display_order: 0 });

    expect(() => createProduct('tailored-linen-shirt', categoryId)).toThrow(
      /UNIQUE constraint failed/,
    );
    expect(() => createProduct('negative-price', categoryId, { priceMinor: -1 })).toThrow(
      /CHECK constraint failed/,
    );
    expect(() => createProduct('bad-featured', categoryId, { isFeatured: 2 })).toThrow(
      /CHECK constraint failed/,
    );
    expect(() => createProduct('bad-featured-negative', categoryId, { isFeatured: -1 })).toThrow(
      /CHECK constraint failed/,
    );
    expect(() => createProduct('unknown-category', 999_999)).toThrow(
      /FOREIGN KEY constraint failed/,
    );

    const featuredId = createProduct('featured-product', categoryId, {
      isFeatured: 1,
      displayOrder: 2,
    });
    expect(featuredId).toBeGreaterThan(0);
    expect(() => db.prepare('DELETE FROM categories WHERE id = ?').run(categoryId)).toThrow(
      /FOREIGN KEY constraint failed/,
    );
  });

  it('creates product_images with dimension checks, unique position per product, and cascade FK', () => {
    expect(tableExists(db, 'product_images')).toBe(true);
    const columns = Object.fromEntries(
      getColumns(db, 'product_images').map((column) => [column.name, column]),
    );
    expect(Object.keys(columns)).toEqual([
      'id',
      'product_id',
      'path',
      'alt_text',
      'width',
      'height',
      'position',
    ]);
    expect(columns.id).toMatchObject({
      type: 'integer',
      notNull: true,
      primaryKeyPosition: 1,
    });
    expect(columns.product_id).toMatchObject({ type: 'integer', notNull: true });
    expect(columns.path).toMatchObject({ type: 'text', notNull: true });
    expect(columns.alt_text).toMatchObject({ type: 'text', notNull: true });
    expect(columns.width).toMatchObject({ type: 'integer', notNull: true });
    expect(columns.height).toMatchObject({ type: 'integer', notNull: true });
    expect(columns.position).toMatchObject({
      type: 'integer',
      notNull: true,
      defaultValue: '0',
    });
    expect(getForeignKeys(db, 'product_images')).toEqual([
      { from: 'product_id', table: 'products', to: 'id', onDelete: 'CASCADE' },
    ]);
    expect(hasIndex(db, 'product_images', ['product_id', 'position'], false)).toBe(true);
    expect(hasIndex(db, 'product_images', ['product_id', 'position'], true)).toBe(true);

    const categoryId = createCategory('images-category');
    const productId = createProduct('imaged-product', categoryId);
    const insertImage = db.prepare(
      'INSERT INTO product_images (product_id, path, alt_text, width, height, position) VALUES (?, ?, ?, ?, ?, ?)',
    );
    db.prepare(
      'INSERT INTO product_images (product_id, path, alt_text, width, height) VALUES (?, ?, ?, ?, ?)',
    ).run(productId, '/images/products/imaged-main.webp', 'Main view', 800, 1000);
    expect(
      (
        db
          .prepare('SELECT position, width, height FROM product_images WHERE product_id = ?')
          .get(productId) as { position: number; width: number; height: number }
      ).position,
    ).toBe(0);

    expect(() =>
      insertImage.run(productId, '/images/products/dup.webp', 'Duplicate position', 800, 1000, 0),
    ).toThrow(/UNIQUE constraint failed/);
    expect(() =>
      insertImage.run(productId, '/images/products/alt.webp', 'Second view', 800, 1000, 1),
    ).not.toThrow();
    expect(() =>
      insertImage.run(productId, '/images/products/zero.webp', 'Zero width', 0, 1000, 2),
    ).toThrow(/CHECK constraint failed/);
    expect(() =>
      insertImage.run(productId, '/images/products/neg.webp', 'Negative height', 800, -1, 2),
    ).toThrow(/CHECK constraint failed/);
    expect(() =>
      insertImage.run(999_999, '/images/products/missing.webp', 'Missing product', 800, 1000, 0),
    ).toThrow(/FOREIGN KEY constraint failed/);
    expect(() =>
      insertImage.run(productId, '/images/products/null-alt.webp', null, 800, 1000, 2),
    ).toThrow(/NOT NULL constraint failed/);

    expect(
      (
        db
          .prepare('SELECT COUNT(*) AS count FROM product_images WHERE product_id = ?')
          .get(productId) as { count: number }
      ).count,
    ).toBe(2);
    db.prepare('DELETE FROM products WHERE id = ?').run(productId);
    expect(
      (
        db
          .prepare('SELECT COUNT(*) AS count FROM product_images WHERE product_id = ?')
          .get(productId) as { count: number }
      ).count,
    ).toBe(0);
  });

  it('creates product_variants with stock checks, size/colour uniqueness, defaults, and cascade FK', () => {
    expect(tableExists(db, 'product_variants')).toBe(true);
    const columns = Object.fromEntries(
      getColumns(db, 'product_variants').map((column) => [column.name, column]),
    );
    expect(Object.keys(columns)).toEqual([
      'id',
      'product_id',
      'size',
      'colour',
      'stock',
      'created_at',
      'updated_at',
    ]);
    expect(columns.id).toMatchObject({ type: 'integer', notNull: true, primaryKeyPosition: 1 });
    expect(columns.product_id).toMatchObject({ type: 'integer', notNull: true });
    expect(columns.size).toMatchObject({ type: 'text', notNull: true });
    expect(columns.colour).toMatchObject({ type: 'text', notNull: true });
    expect(columns.stock).toMatchObject({
      type: 'integer',
      notNull: true,
      defaultValue: '0',
    });
    expect(columns.created_at).toMatchObject({ type: 'text', notNull: true });
    expect(columns.updated_at).toMatchObject({ type: 'text', notNull: true });

    expect(getForeignKeys(db, 'product_variants')).toEqual([
      { from: 'product_id', table: 'products', to: 'id', onDelete: 'CASCADE' },
    ]);
    expect(hasIndex(db, 'product_variants', ['product_id'], false)).toBe(true);
    expect(hasIndex(db, 'product_variants', ['product_id', 'size', 'colour'], true)).toBe(true);

    const categoryId = createCategory('variants-category');
    const productId = createProduct('variant-product', categoryId);
    const otherProductId = createProduct('other-variant-product', categoryId);
    const insertVariant = db.prepare(
      'INSERT INTO product_variants (product_id, size, colour, stock, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    );
    db.prepare(
      'INSERT INTO product_variants (product_id, size, colour, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
    ).run(productId, 'M', 'Ecru', NOW, NOW);
    expect(
      (
        db
          .prepare("SELECT stock FROM product_variants WHERE product_id = ? AND size = 'M'")
          .get(productId) as { stock: number }
      ).stock,
    ).toBe(0);

    expect(() => insertVariant.run(productId, 'M', 'Ecru', 2, NOW, NOW)).toThrow(
      /UNIQUE constraint failed/,
    );
    expect(() => insertVariant.run(productId, 'L', 'Ecru', -1, NOW, NOW)).toThrow(
      /CHECK constraint failed/,
    );
    expect(() => insertVariant.run(productId, 'S', 'Ecru', 3, NOW, NOW)).not.toThrow();
    expect(() => insertVariant.run(productId, 'M', 'Navy', 2, NOW, NOW)).not.toThrow();
    expect(() => insertVariant.run(otherProductId, 'M', 'Ecru', 2, NOW, NOW)).not.toThrow();
    expect(() => insertVariant.run(999_999, 'M', 'Ecru', 2, NOW, NOW)).toThrow(
      /FOREIGN KEY constraint failed/,
    );
    expect(() => insertVariant.run(productId, 'XL', null, 1, NOW, NOW)).toThrow(
      /NOT NULL constraint failed/,
    );

    expect(
      (
        db
          .prepare('SELECT COUNT(*) AS count FROM product_variants WHERE product_id = ?')
          .get(productId) as { count: number }
      ).count,
    ).toBe(3);
    db.prepare('DELETE FROM products WHERE id = ?').run(productId);
    expect(
      (
        db
          .prepare('SELECT COUNT(*) AS count FROM product_variants WHERE product_id = ?')
          .get(productId) as { count: number }
      ).count,
    ).toBe(0);
  });
});
