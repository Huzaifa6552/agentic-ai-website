import type Database from 'better-sqlite3';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createSchemaDatabase,
  getColumns,
  getForeignKeys,
  getIndexes,
  getTableSql,
  hasIndex,
  tableExists,
} from '../support/schema-db';

let db: Database.Database;

const SETTINGS_COLUMNS = [
  'id',
  'store_name',
  'currency_code',
  'currency_locale',
  'delivery_fee_minor',
  'hero_eyebrow',
  'hero_headline',
  'hero_body',
  'hero_image_path',
  'hero_image_alt',
  'hero_cta_label',
  'hero_cta_href',
  'delivery_summary',
  'returns_summary',
  'help_delivery',
  'help_returns',
  'help_privacy',
  'help_contact',
  'updated_at',
];

const SETTINGS_REQUIRED_TEXT = [
  'store_name',
  'currency_code',
  'currency_locale',
  'hero_headline',
  'hero_body',
  'hero_image_path',
  'hero_image_alt',
  'hero_cta_label',
  'hero_cta_href',
  'delivery_summary',
  'returns_summary',
  'help_delivery',
  'help_returns',
  'help_privacy',
  'help_contact',
  'updated_at',
];

function baseSettingsRow(): Record<string, string | number | null> {
  return {
    id: 1,
    store_name: 'Atelier North',
    currency_code: 'GBP',
    currency_locale: 'en-GB',
    delivery_fee_minor: 499,
    hero_eyebrow: null,
    hero_headline: 'Considered pieces for every day',
    hero_body: 'A wardrobe built on natural fibres and honest cuts.',
    hero_image_path: '/images/hero/hero.webp',
    hero_image_alt: 'Model wearing a tailored linen shirt',
    hero_cta_label: 'Shop the collection',
    hero_cta_href: '/catalogue',
    delivery_summary: 'Flat £4.99 delivery, paid by Cash on Delivery.',
    returns_summary: 'Return unworn items within 30 days.',
    help_delivery: 'Delivery is £4.99 and paid by Cash on Delivery.',
    help_returns: 'Returns are accepted within 30 days.',
    help_privacy: 'We store only the details needed to fulfil your order.',
    help_contact: 'Contact us by email for help with an order.',
    updated_at: '2026-12-20T10:00:00.000Z',
  };
}

function insertSettings(
  overrides: Record<string, string | number | null> = {},
  omit: string | null = null,
): void {
  const row = { ...baseSettingsRow(), ...overrides };
  const entries = Object.entries(row).filter(([column]) => column !== omit);
  const columns = entries.map(([column]) => `"${column}"`).join(', ');
  const placeholders = entries.map(() => '?').join(', ');
  db.prepare(`INSERT INTO store_settings (${columns}) VALUES (${placeholders})`).run(
    ...entries.map(([, value]) => value),
  );
}

beforeAll(async () => {
  db = await createSchemaDatabase();
});

afterAll(() => {
  db.close();
});

describe('storefront schema', () => {
  it('creates store_settings with the required nullable/required fields and singleton guard', () => {
    expect(tableExists(db, 'store_settings')).toBe(true);
    expect(getColumns(db, 'store_settings').map((column) => column.name)).toEqual(SETTINGS_COLUMNS);

    const columns = Object.fromEntries(
      getColumns(db, 'store_settings').map((column) => [column.name, column]),
    );
    expect(columns.id?.primaryKeyPosition).toBe(1);
    expect(columns.hero_eyebrow).toMatchObject({ notNull: false, type: 'text' });
    for (const name of SETTINGS_REQUIRED_TEXT) {
      expect(columns[name], name).toMatchObject({ notNull: true });
    }
    expect(columns.delivery_fee_minor).toMatchObject({ notNull: true, type: 'integer' });
    expect(columns.updated_at).toMatchObject({ notNull: true, type: 'text' });

    expect(() => insertSettings({ id: 2 })).toThrow(/CHECK constraint failed/);
    expect(() => insertSettings({ delivery_fee_minor: -1 })).toThrow(/CHECK constraint failed/);
    expect(() => insertSettings({ currency_code: 'POUNDS' })).toThrow(/CHECK constraint failed/);

    for (const required of SETTINGS_REQUIRED_TEXT) {
      expect(() => insertSettings({}, required), required).toThrow(/NOT NULL constraint failed/);
    }

    expect(() => insertSettings()).not.toThrow();
    expect(() => insertSettings()).toThrow(/UNIQUE constraint failed|PRIMARY KEY/);
    const row = db.prepare('SELECT * FROM store_settings WHERE id = 1').get() as {
      delivery_fee_minor: number;
      hero_eyebrow: string | null;
      updated_at: string;
    };
    expect(row).toMatchObject({
      delivery_fee_minor: 499,
      hero_eyebrow: null,
      updated_at: '2026-12-20T10:00:00.000Z',
    });
  });

  it('enforces the store_settings singleton and fee checks in the table definition', () => {
    const sql = getTableSql(db, 'store_settings');
    expect(sql).toMatch(/id.*=.*1/i);
    expect(sql).toMatch(/delivery_fee_minor.*>=.*0/i);
  });

  it('creates categories with unique slug, defaults, timestamps, and ordering index', () => {
    expect(tableExists(db, 'categories')).toBe(true);
    const columns = Object.fromEntries(
      getColumns(db, 'categories').map((column) => [column.name, column]),
    );
    expect(Object.keys(columns)).toEqual([
      'id',
      'slug',
      'name',
      'description',
      'display_order',
      'created_at',
      'updated_at',
    ]);
    expect(columns.id).toMatchObject({ type: 'integer', notNull: true, primaryKeyPosition: 1 });
    expect(columns.slug).toMatchObject({ type: 'text', notNull: true });
    expect(columns.name).toMatchObject({ type: 'text', notNull: true });
    expect(columns.description).toMatchObject({ type: 'text', notNull: false });
    expect(columns.display_order).toMatchObject({
      type: 'integer',
      notNull: true,
      defaultValue: '0',
    });
    expect(columns.created_at).toMatchObject({ type: 'text', notNull: true });
    expect(columns.updated_at).toMatchObject({ type: 'text', notNull: true });

    expect(hasIndex(db, 'categories', ['slug'], true)).toBe(true);
    expect(hasIndex(db, 'categories', ['display_order', 'name'], false)).toBe(true);

    const insert = db.prepare(
      'INSERT INTO categories (slug, name, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
    );
    insert.run('women', 'Women', null, '2026-12-20T10:00:00.000Z', '2026-12-20T10:00:00.000Z');
    const row = db.prepare("SELECT * FROM categories WHERE slug = 'women'").get() as {
      id: number;
      display_order: number;
    };
    expect(row.id).toBeGreaterThan(0);
    expect(row.display_order).toBe(0);

    expect(() =>
      insert.run(
        'women',
        'Duplicate',
        null,
        '2026-12-20T10:00:00.000Z',
        '2026-12-20T10:00:00.000Z',
      ),
    ).toThrow(/UNIQUE constraint failed/);
    expect(() =>
      insert.run('men', null, null, '2026-12-20T10:00:00.000Z', '2026-12-20T10:00:00.000Z'),
    ).toThrow(/NOT NULL constraint failed/);
    expect(() =>
      db
        .prepare('INSERT INTO categories (slug, name, created_at) VALUES (?, ?, ?)')
        .run('accessories', 'Accessories', '2026-12-20T10:00:00.000Z'),
    ).toThrow(/NOT NULL constraint failed/);
  });

  it('creates collections with unique slug, preview fields, and newest-first index', () => {
    expect(tableExists(db, 'collections')).toBe(true);
    const columns = Object.fromEntries(
      getColumns(db, 'collections').map((column) => [column.name, column]),
    );
    expect(Object.keys(columns)).toEqual([
      'id',
      'slug',
      'name',
      'description',
      'preview_image_path',
      'preview_image_alt',
      'created_at',
      'updated_at',
    ]);
    expect(columns.id).toMatchObject({ type: 'integer', primaryKeyPosition: 1 });
    expect(columns.slug).toMatchObject({ type: 'text', notNull: true });
    expect(columns.name).toMatchObject({ type: 'text', notNull: true });
    expect(columns.description).toMatchObject({ type: 'text', notNull: false });
    expect(columns.preview_image_path).toMatchObject({ type: 'text', notNull: true });
    expect(columns.preview_image_alt).toMatchObject({ type: 'text', notNull: true });
    expect(columns.created_at).toMatchObject({ type: 'text', notNull: true });
    expect(columns.updated_at).toMatchObject({ type: 'text', notNull: true });

    expect(hasIndex(db, 'collections', ['slug'], true)).toBe(true);
    expect(hasIndex(db, 'collections', ['created_at', 'id'], false)).toBe(true);
    const orderingIndex = getIndexes(db, 'collections').find(
      (index) => index.columns.join(',') === 'created_at,id',
    );
    expect(orderingIndex?.sql).toMatch(/["`]?created_at["`]?\s+DESC/i);
    expect(orderingIndex?.sql).toMatch(/["`]?id["`]?\s+DESC/i);

    const insert = db.prepare(
      'INSERT INTO collections (slug, name, description, preview_image_path, preview_image_alt, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    );
    insert.run(
      'new-season-essentials',
      'New Season Essentials',
      'Fresh layers for the season.',
      '/images/collections/new-season-essentials.webp',
      'Neutral layers arranged on a rail',
      '2026-12-18T10:00:00.000Z',
      '2026-12-18T10:00:00.000Z',
    );
    expect(() =>
      insert.run(
        'new-season-essentials',
        'Duplicate',
        null,
        '/images/collections/x.webp',
        'Duplicate preview',
        '2026-12-19T10:00:00.000Z',
        '2026-12-19T10:00:00.000Z',
      ),
    ).toThrow(/UNIQUE constraint failed/);
    expect(() =>
      insert.run(
        'missing-preview',
        'Missing Preview',
        null,
        null,
        'Alt',
        '2026-12-19T10:00:00.000Z',
        '2026-12-19T10:00:00.000Z',
      ),
    ).toThrow(/NOT NULL constraint failed/);
  });

  it('creates collection_products with composite PK, ordered positions, indexes, and cascade FKs', () => {
    expect(tableExists(db, 'collection_products')).toBe(true);
    const columns = getColumns(db, 'collection_products');
    expect(columns.map((column) => column.name)).toEqual([
      'collection_id',
      'product_id',
      'position',
    ]);
    expect(columns.find((column) => column.name === 'collection_id')?.primaryKeyPosition).toBe(1);
    expect(columns.find((column) => column.name === 'product_id')?.primaryKeyPosition).toBe(2);
    expect(columns.find((column) => column.name === 'position')).toMatchObject({
      type: 'integer',
      notNull: true,
      defaultValue: '0',
    });
    expect(getForeignKeys(db, 'collection_products')).toEqual(
      expect.arrayContaining([
        {
          from: 'collection_id',
          table: 'collections',
          to: 'id',
          onDelete: 'CASCADE',
        },
        { from: 'product_id', table: 'products', to: 'id', onDelete: 'CASCADE' },
      ]),
    );
    expect(hasIndex(db, 'collection_products', ['product_id'], false)).toBe(true);

    const categoryId = (
      db
        .prepare(
          'INSERT INTO categories (slug, name, created_at, updated_at) VALUES (?, ?, ?, ?) RETURNING id',
        )
        .get('men', 'Men', '2026-12-20T10:00:00.000Z', '2026-12-20T10:00:00.000Z') as { id: number }
    ).id;
    const collectionId = (
      db
        .prepare(
          'INSERT INTO collections (slug, name, preview_image_path, preview_image_alt, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?) RETURNING id',
        )
        .get(
          'weekend-edit',
          'Weekend Edit',
          '/images/collections/weekend-edit.webp',
          'Relaxed weekend clothing',
          '2026-12-19T10:00:00.000Z',
          '2026-12-19T10:00:00.000Z',
        ) as { id: number }
    ).id;
    const insertProduct = db.prepare(
      'INSERT INTO products (slug, name, description, price_minor, category_id, is_featured, display_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    );
    const productOneId = insertProduct.run(
      'tailored-linen-shirt',
      'Tailored Linen Shirt',
      'A breathable linen shirt.',
      2400,
      categoryId,
      1,
      1,
      '2026-12-20T10:00:00.000Z',
      '2026-12-20T10:00:00.000Z',
    ).lastInsertRowid as number;
    const productTwoId = insertProduct.run(
      'relaxed-oxford-shirt',
      'Relaxed Oxford Shirt',
      'A soft cotton oxford shirt.',
      2200,
      categoryId,
      0,
      2,
      '2026-12-20T10:00:00.000Z',
      '2026-12-20T10:00:00.000Z',
    ).lastInsertRowid as number;

    const insertMembership = db.prepare(
      'INSERT INTO collection_products (collection_id, product_id) VALUES (?, ?)',
    );
    insertMembership.run(collectionId, productOneId);
    expect(
      (
        db
          .prepare(
            'SELECT position FROM collection_products WHERE collection_id = ? AND product_id = ?',
          )
          .get(collectionId, productOneId) as { position: number }
      ).position,
    ).toBe(0);

    expect(() => insertMembership.run(collectionId, productOneId)).toThrow(
      /UNIQUE constraint failed|PRIMARY KEY/,
    );
    expect(() => insertMembership.run(collectionId, 999_999)).toThrow(
      /FOREIGN KEY constraint failed/,
    );
    expect(() => insertMembership.run(999_999, productTwoId)).toThrow(
      /FOREIGN KEY constraint failed/,
    );

    insertMembership.run(collectionId, productTwoId);

    db.prepare('DELETE FROM collections WHERE id = ?').run(collectionId);
    expect(
      (
        db
          .prepare('SELECT COUNT(*) AS count FROM collection_products WHERE collection_id = ?')
          .get(collectionId) as { count: number }
      ).count,
    ).toBe(0);

    const secondCollectionId = (
      db
        .prepare(
          'INSERT INTO collections (slug, name, preview_image_path, preview_image_alt, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?) RETURNING id',
        )
        .get(
          'timeless-basics',
          'Timeless Basics',
          '/images/collections/timeless-basics.webp',
          'Everyday wardrobe basics',
          '2026-12-17T10:00:00.000Z',
          '2026-12-17T10:00:00.000Z',
        ) as { id: number }
    ).id;
    insertMembership.run(secondCollectionId, productOneId);
    db.prepare('DELETE FROM products WHERE id = ?').run(productOneId);
    expect(
      (
        db
          .prepare('SELECT COUNT(*) AS count FROM collection_products WHERE product_id = ?')
          .get(productOneId) as { count: number }
      ).count,
    ).toBe(0);
  });
});
