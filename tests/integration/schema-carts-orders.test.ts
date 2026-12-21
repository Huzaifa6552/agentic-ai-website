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
const CART_ID = '3f4c1a2b-4d5e-4f60-8a7b-9c0d1e2f3a4b';
const CHECKOUT_TOKEN = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';

function createVariant(slug: string, stock = 3): { productId: number; variantId: number } {
  const category = db.prepare('SELECT id FROM categories ORDER BY id LIMIT 1').get() as
    { id: number } | undefined;
  let categoryId: number;
  if (category) {
    categoryId = category.id;
  } else {
    categoryId = (
      db
        .prepare(
          'INSERT INTO categories (slug, name, created_at, updated_at) VALUES (?, ?, ?, ?) RETURNING id',
        )
        .get('women', 'Women', NOW, NOW) as { id: number }
    ).id;
  }
  const productId = Number(
    db
      .prepare(
        'INSERT INTO products (slug, name, description, price_minor, category_id, is_featured, display_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .run(slug, slug, `Description for ${slug}`, 2400, categoryId, 0, 0, NOW, NOW).lastInsertRowid,
  );
  const variantId = Number(
    db
      .prepare(
        'INSERT INTO product_variants (product_id, size, colour, stock, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(productId, 'M', 'Ecru', stock, NOW, NOW).lastInsertRowid,
  );
  return { productId, variantId };
}

function createCart(id: string, token: string): void {
  db.prepare(
    'INSERT INTO carts (id, checkout_token, created_at, last_activity_at, updated_at) VALUES (?, ?, ?, ?, ?)',
  ).run(id, token, NOW, NOW, NOW);
}

function orderRow(
  overrides: Record<string, string | number> = {},
): Record<string, string | number> {
  return {
    reference: 'FS-7K2M9QX4TA',
    checkout_token: CHECKOUT_TOKEN,
    source_cart_id: CART_ID,
    customer_name: 'Alex Morgan',
    email: 'alex@example.com',
    phone: '+44 7700 900123',
    delivery_address: '12 Market Street\nBristol\nBS1 4QA',
    subtotal_minor: 4800,
    delivery_fee_minor: 499,
    total_minor: 5299,
    currency_code: 'GBP',
    created_at: NOW,
    ...overrides,
  };
}

function insertOrder(overrides: Record<string, string | number> = {}): number {
  const row = orderRow(overrides);
  const entries = Object.entries(row);
  const sql = `INSERT INTO orders (${entries.map(([column]) => `"${column}"`).join(', ')}) VALUES (${entries.map(() => '?').join(', ')})`;
  return Number(db.prepare(sql).run(...entries.map(([, value]) => value)).lastInsertRowid);
}

beforeAll(async () => {
  db = await createSchemaDatabase();
});

afterAll(() => {
  db.close();
});

describe('cart and order schema', () => {
  it('creates carts with text UUID primary key, unique checkout token, and activity index', () => {
    expect(tableExists(db, 'carts')).toBe(true);
    const columns = Object.fromEntries(
      getColumns(db, 'carts').map((column) => [column.name, column]),
    );
    expect(Object.keys(columns)).toEqual([
      'id',
      'checkout_token',
      'created_at',
      'last_activity_at',
      'updated_at',
    ]);
    expect(columns.id).toMatchObject({
      type: 'text',
      notNull: true,
      primaryKeyPosition: 1,
    });
    expect(columns.checkout_token).toMatchObject({ type: 'text', notNull: true });
    expect(columns.created_at).toMatchObject({ type: 'text', notNull: true });
    expect(columns.last_activity_at).toMatchObject({ type: 'text', notNull: true });
    expect(columns.updated_at).toMatchObject({ type: 'text', notNull: true });
    expect(getForeignKeys(db, 'carts')).toEqual([]);

    expect(hasIndex(db, 'carts', ['checkout_token'], true)).toBe(true);
    expect(hasIndex(db, 'carts', ['last_activity_at'], false)).toBe(true);

    createCart(CART_ID, CHECKOUT_TOKEN);
    expect(() => createCart(CART_ID, 'b1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d')).toThrow(
      /UNIQUE constraint failed|PRIMARY KEY/,
    );
    expect(() => createCart('c1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d', CHECKOUT_TOKEN)).toThrow(
      /UNIQUE constraint failed/,
    );
    expect(() =>
      db
        .prepare(
          'INSERT INTO carts (id, checkout_token, created_at, last_activity_at) VALUES (?, ?, ?, ?)',
        )
        .run(
          'd1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
          'e1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
          NOW,
          NOW,
        ),
    ).toThrow(/NOT NULL constraint failed/);
  });

  it('creates cart_lines with composite primary key, quantity check, cascades, restrict, and indexes', () => {
    expect(tableExists(db, 'cart_lines')).toBe(true);
    const columns = Object.fromEntries(
      getColumns(db, 'cart_lines').map((column) => [column.name, column]),
    );
    expect(Object.keys(columns)).toEqual([
      'cart_id',
      'variant_id',
      'quantity',
      'created_at',
      'updated_at',
    ]);
    expect(columns.cart_id).toMatchObject({
      type: 'text',
      notNull: true,
      primaryKeyPosition: 1,
    });
    expect(columns.variant_id).toMatchObject({
      type: 'integer',
      notNull: true,
      primaryKeyPosition: 2,
    });
    expect(columns.quantity).toMatchObject({ type: 'integer', notNull: true });
    expect(columns.created_at).toMatchObject({ type: 'text', notNull: true });
    expect(columns.updated_at).toMatchObject({ type: 'text', notNull: true });

    expect(getForeignKeys(db, 'cart_lines')).toEqual(
      expect.arrayContaining([
        { from: 'cart_id', table: 'carts', to: 'id', onDelete: 'CASCADE' },
        { from: 'variant_id', table: 'product_variants', to: 'id', onDelete: 'RESTRICT' },
      ]),
    );
    expect(hasIndex(db, 'cart_lines', ['cart_id'], false)).toBe(true);
    expect(hasIndex(db, 'cart_lines', ['variant_id'], false)).toBe(true);

    const { variantId } = createVariant('cart-line-product', 3);
    const secondCartId = 'f1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
    createCart(secondCartId, 'a2b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d');
    const insertLine = db.prepare(
      'INSERT INTO cart_lines (cart_id, variant_id, quantity, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
    );
    insertLine.run(secondCartId, variantId, 2, NOW, NOW);
    expect(() => insertLine.run(secondCartId, variantId, 1, NOW, NOW)).toThrow(
      /UNIQUE constraint failed|PRIMARY KEY/,
    );
    expect(() => insertLine.run(secondCartId, variantId, 0, NOW, NOW)).toThrow(
      /UNIQUE constraint failed|PRIMARY KEY|CHECK constraint failed/,
    );

    const thirdCartId = 'b2b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
    createCart(thirdCartId, 'c2b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d');
    expect(() => insertLine.run(thirdCartId, variantId, 0, NOW, NOW)).toThrow(
      /CHECK constraint failed/,
    );
    expect(() => insertLine.run(thirdCartId, variantId, -1, NOW, NOW)).toThrow(
      /CHECK constraint failed/,
    );
    expect(() => insertLine.run('missing-cart', variantId, 1, NOW, NOW)).toThrow(
      /FOREIGN KEY constraint failed/,
    );
    expect(() => insertLine.run(thirdCartId, 999_999, 1, NOW, NOW)).toThrow(
      /FOREIGN KEY constraint failed/,
    );
    expect(() => insertLine.run(thirdCartId, variantId, 1, NOW, NOW)).not.toThrow();

    expect(() => db.prepare('DELETE FROM product_variants WHERE id = ?').run(variantId)).toThrow(
      /FOREIGN KEY constraint failed/,
    );

    insertLine.run(CART_ID, variantId, 1, NOW, NOW);
    db.prepare('DELETE FROM carts WHERE id = ?').run(secondCartId);
    expect(
      (
        db
          .prepare('SELECT COUNT(*) AS count FROM cart_lines WHERE cart_id = ?')
          .get(secondCartId) as { count: number }
      ).count,
    ).toBe(0);
  });

  it('creates orders with unique reference/tokens, status/COD checks, totals arithmetic, defaults, and no cart FK', () => {
    expect(tableExists(db, 'orders')).toBe(true);
    const columns = Object.fromEntries(
      getColumns(db, 'orders').map((column) => [column.name, column]),
    );
    expect(Object.keys(columns)).toEqual([
      'id',
      'reference',
      'checkout_token',
      'source_cart_id',
      'status',
      'customer_name',
      'email',
      'phone',
      'delivery_address',
      'subtotal_minor',
      'delivery_fee_minor',
      'total_minor',
      'payment_method',
      'currency_code',
      'created_at',
    ]);
    expect(columns.id).toMatchObject({
      type: 'integer',
      notNull: true,
      primaryKeyPosition: 1,
    });
    for (const name of [
      'reference',
      'checkout_token',
      'source_cart_id',
      'status',
      'customer_name',
      'email',
      'phone',
      'delivery_address',
      'payment_method',
      'currency_code',
      'created_at',
    ]) {
      expect(columns[name], name).toMatchObject({ type: 'text', notNull: true });
    }
    for (const name of ['subtotal_minor', 'delivery_fee_minor', 'total_minor']) {
      expect(columns[name], name).toMatchObject({ type: 'integer', notNull: true });
    }
    expect(columns.status?.defaultValue?.replace(/^'|'$/g, '')).toBe('Placed');
    expect(columns.payment_method?.defaultValue?.replace(/^'|'$/g, '')).toBe('Cash on Delivery');

    expect(getForeignKeys(db, 'orders')).toEqual([]);
    expect(hasIndex(db, 'orders', ['reference'], true)).toBe(true);
    expect(hasIndex(db, 'orders', ['checkout_token'], true)).toBe(true);
    expect(hasIndex(db, 'orders', ['created_at'], false)).toBe(true);

    const firstOrderId = insertOrder();
    const stored = db
      .prepare('SELECT status, payment_method FROM orders WHERE id = ?')
      .get(firstOrderId) as { status: string; payment_method: string };
    expect(stored).toEqual({ status: 'Placed', payment_method: 'Cash on Delivery' });
  });

  it('rejects invalid order values and duplicates', () => {
    expect(() =>
      insertOrder({
        reference: 'FS-7K2M9QX4TA',
        checkout_token: '22222222-2222-4222-8222-222222222222',
      }),
    ).toThrow(/UNIQUE constraint failed/);
    expect(() =>
      insertOrder({
        reference: 'FS-AAAAAAAAAA',
        checkout_token: CHECKOUT_TOKEN,
      }),
    ).toThrow(/UNIQUE constraint failed/);
    const validToken = (suffix: number) =>
      `33333333-3333-4333-8333-${String(suffix).padStart(12, '0')}`;
    expect(() =>
      insertOrder({
        reference: 'FS-AAAAAAAAAA',
        checkout_token: validToken(1),
        subtotal_minor: -1,
        total_minor: 498,
      }),
    ).toThrow(/CHECK constraint failed/);
    expect(() =>
      insertOrder({
        reference: 'FS-AAAAAAAAAA',
        checkout_token: validToken(2),
        delivery_fee_minor: -1,
        total_minor: 4799,
      }),
    ).toThrow(/CHECK constraint failed/);
    expect(() =>
      insertOrder({
        reference: 'FS-AAAAAAAAAA',
        checkout_token: validToken(3),
        subtotal_minor: 4800,
        delivery_fee_minor: 499,
        total_minor: 5300,
      }),
    ).toThrow(/CHECK constraint failed/);
    expect(() =>
      insertOrder({
        reference: 'FS-AAAAAAAAAA',
        checkout_token: validToken(4),
        status: 'Shipped',
      }),
    ).toThrow(/CHECK constraint failed/);
    expect(() =>
      insertOrder({
        reference: 'FS-AAAAAAAAAA',
        checkout_token: validToken(5),
        payment_method: 'Card',
      }),
    ).toThrow(/CHECK constraint failed/);
    expect(() =>
      insertOrder({
        reference: 'FS-AAAAAAAAAA',
        checkout_token: validToken(6),
        currency_code: 'GB',
      }),
    ).toThrow(/CHECK constraint failed/);
    expect(() =>
      insertOrder({
        reference: 'FS-AAAAAAAAAA',
        checkout_token: validToken(7),
        email: null as unknown as string,
      }),
    ).toThrow(/NOT NULL constraint failed/);
  });

  it('creates order_items with snapshot fields, total arithmetic check, cascade FK, and no catalogue FK', () => {
    expect(tableExists(db, 'order_items')).toBe(true);
    const columns = Object.fromEntries(
      getColumns(db, 'order_items').map((column) => [column.name, column]),
    );
    expect(Object.keys(columns)).toEqual([
      'id',
      'order_id',
      'position',
      'product_name',
      'size',
      'colour',
      'unit_price_minor',
      'quantity',
      'line_total_minor',
    ]);
    expect(columns.id).toMatchObject({
      type: 'integer',
      notNull: true,
      primaryKeyPosition: 1,
    });
    expect(columns.order_id).toMatchObject({ type: 'integer', notNull: true });
    expect(columns.position).toMatchObject({
      type: 'integer',
      notNull: true,
      defaultValue: '0',
    });
    for (const name of ['product_name', 'size', 'colour']) {
      expect(columns[name], name).toMatchObject({ type: 'text', notNull: true });
    }
    for (const name of ['unit_price_minor', 'quantity', 'line_total_minor']) {
      expect(columns[name], name).toMatchObject({ type: 'integer', notNull: true });
    }

    expect(getForeignKeys(db, 'order_items')).toEqual([
      { from: 'order_id', table: 'orders', to: 'id', onDelete: 'CASCADE' },
    ]);
    expect(hasIndex(db, 'order_items', ['order_id', 'position'], false)).toBe(true);

    const orderId = insertOrder({
      reference: 'FS-ORDERITEM1',
      checkout_token: '44444444-4444-4444-8444-444444444444',
    });
    const insertItem = db.prepare(
      'INSERT INTO order_items (order_id, position, product_name, size, colour, unit_price_minor, quantity, line_total_minor) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    );
    db.prepare(
      'INSERT INTO order_items (order_id, product_name, size, colour, unit_price_minor, quantity, line_total_minor) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ).run(orderId, 'Tailored Linen Shirt', 'M', 'Ecru', 2400, 2, 4800);
    expect(
      db
        .prepare('SELECT position, line_total_minor FROM order_items WHERE order_id = ?')
        .get(orderId) as { position: number; line_total_minor: number },
    ).toEqual({ position: 0, line_total_minor: 4800 });

    expect(() => insertItem.run(orderId, 1, 'Broken', 'M', 'Ecru', -1, 1, -1)).toThrow(
      /CHECK constraint failed/,
    );
    expect(() => insertItem.run(orderId, 1, 'Broken', 'M', 'Ecru', 2400, 0, 0)).toThrow(
      /CHECK constraint failed/,
    );
    expect(() => insertItem.run(orderId, 1, 'Broken', 'M', 'Ecru', 2400, 2, 4801)).toThrow(
      /CHECK constraint failed/,
    );
    expect(() => insertItem.run(orderId, 1, 'Broken', 'M', null, 2400, 1, 2400)).toThrow(
      /NOT NULL constraint failed/,
    );
    expect(() => insertItem.run(999_999, 1, 'Missing order', 'M', 'Ecru', 2400, 1, 2400)).toThrow(
      /FOREIGN KEY constraint failed/,
    );
    expect(() =>
      insertItem.run(orderId, 1, 'Second line', 'L', 'Navy', 1800, 1, 1800),
    ).not.toThrow();

    const { variantId } = createVariant('snapshot-product', 2);
    db.prepare(
      'INSERT INTO order_items (order_id, position, product_name, size, colour, unit_price_minor, quantity, line_total_minor) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    ).run(orderId, 2, 'Snapshot Product', 'M', 'Ecru', 2400, 1, 2400);
    expect(() =>
      db.prepare('DELETE FROM product_variants WHERE id = ?').run(variantId),
    ).not.toThrow();
    expect(
      (
        db.prepare('SELECT COUNT(*) AS count FROM order_items WHERE order_id = ?').get(orderId) as {
          count: number;
        }
      ).count,
    ).toBe(3);

    db.prepare('DELETE FROM orders WHERE id = ?').run(orderId);
    expect(
      (
        db.prepare('SELECT COUNT(*) AS count FROM order_items WHERE order_id = ?').get(orderId) as {
          count: number;
        }
      ).count,
    ).toBe(0);
  });
});
