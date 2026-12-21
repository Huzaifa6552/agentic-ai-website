import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createDatabase, runMigrations, withImmediateTransaction } from '@/db/client';
import { categories } from '@/db/schema';

const NOW = '2026-12-20T10:00:00.000Z';
const ALL_TABLES = [
  'store_settings',
  'categories',
  'collections',
  'collection_products',
  'products',
  'product_images',
  'product_variants',
  'carts',
  'cart_lines',
  'orders',
  'order_items',
  'rate_limit_counters',
];

let tempDirectory: string;
let databasePath: string;
let connections: Array<ReturnType<typeof createDatabase>>;

beforeEach(() => {
  tempDirectory = mkdtempSync(join(tmpdir(), 'fashion-store-db-'));
  databasePath = join(tempDirectory, 'nested', 'store.db');
  connections = [];
});

afterEach(() => {
  for (const connection of connections) {
    if (connection.sqlite.open) connection.close();
  }
  rmSync(tempDirectory, { recursive: true, force: true });
});

describe('database client', () => {
  it('creates the database directory and enforces the required connection pragmas', () => {
    const connection = createDatabase(databasePath);
    connections.push(connection);

    expect(connection.sqlite.pragma('foreign_keys', { simple: true })).toBe(1);
    expect(connection.sqlite.pragma('journal_mode', { simple: true })).toBe('wal');
    expect(connection.sqlite.pragma('busy_timeout', { simple: true })).toBe(5000);
    expect(connection.sqlite.pragma('synchronous', { simple: true })).toBe(1);
  });

  it('applies the generated migrations once and creates all twelve tables', () => {
    const connection = createDatabase(databasePath);
    connections.push(connection);

    runMigrations(connection);
    runMigrations(connection);

    const tableNames = (
      connection.sqlite
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
        .all() as Array<{ name: string }>
    ).map((row) => row.name);
    expect(tableNames).toEqual(expect.arrayContaining([...ALL_TABLES, '__drizzle_migrations']));

    connection.orm
      .insert(categories)
      .values({
        slug: 'women',
        name: 'Women',
        description: null,
        displayOrder: 0,
        createdAt: NOW,
        updatedAt: NOW,
      })
      .run();
    expect(connection.orm.select().from(categories).all()).toHaveLength(1);
  });

  it('commits successful transactions and rolls back thrown errors', () => {
    const connection = createDatabase(databasePath);
    connections.push(connection);
    runMigrations(connection);

    const result = withImmediateTransaction(connection, (tx) => {
      tx.insert(categories)
        .values({
          slug: 'women',
          name: 'Women',
          description: null,
          displayOrder: 0,
          createdAt: NOW,
          updatedAt: NOW,
        })
        .run();
      return 'committed';
    });
    expect(result).toBe('committed');
    expect(connection.orm.select().from(categories).all()).toHaveLength(1);

    expect(() =>
      withImmediateTransaction(connection, (tx) => {
        tx.insert(categories)
          .values({
            slug: 'men',
            name: 'Men',
            description: null,
            displayOrder: 1,
            createdAt: NOW,
            updatedAt: NOW,
          })
          .run();
        throw new Error('force rollback');
      }),
    ).toThrow('force rollback');

    const remaining = connection.orm.select().from(categories).all();
    expect(remaining.map((category) => category.slug)).toEqual(['women']);
  });

  it('begins write transactions with BEGIN IMMEDIATE so another writer is blocked', () => {
    const connection = createDatabase(databasePath);
    connections.push(connection);
    runMigrations(connection);

    const secondConnection = createDatabase(databasePath);
    connections.push(secondConnection);
    secondConnection.sqlite.pragma('busy_timeout = 0');

    let blockedError: unknown;
    withImmediateTransaction(connection, () => {
      try {
        secondConnection.orm
          .insert(categories)
          .values({
            slug: 'accessories',
            name: 'Accessories',
            description: null,
            displayOrder: 2,
            createdAt: NOW,
            updatedAt: NOW,
          })
          .run();
      } catch (error) {
        blockedError = error;
      }
    });

    expect(blockedError).toBeInstanceOf(Error);
    expect((blockedError as Error).message).toMatch(/locked|busy/i);
    expect(connection.orm.select().from(categories).all()).toHaveLength(0);
  });
});
