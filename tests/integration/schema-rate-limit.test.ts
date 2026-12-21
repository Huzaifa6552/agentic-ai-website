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

beforeAll(async () => {
  db = await createSchemaDatabase();
});

afterAll(() => {
  db.close();
});

describe('rate_limit_counters schema', () => {
  it('creates the table with a text primary key, window_start index, and non-negative count check', () => {
    expect(tableExists(db, 'rate_limit_counters')).toBe(true);
    const columns = Object.fromEntries(
      getColumns(db, 'rate_limit_counters').map((column) => [column.name, column]),
    );
    expect(Object.keys(columns)).toEqual(['key', 'window_start', 'count']);
    expect(columns.key).toMatchObject({
      type: 'text',
      notNull: true,
      primaryKeyPosition: 1,
    });
    expect(columns.window_start).toMatchObject({ type: 'integer', notNull: true });
    expect(columns.count).toMatchObject({ type: 'integer', notNull: true });
    expect(getForeignKeys(db, 'rate_limit_counters')).toEqual([]);
    expect(hasIndex(db, 'rate_limit_counters', ['window_start'], false)).toBe(true);

    const insert = db.prepare(
      'INSERT INTO rate_limit_counters (key, window_start, count) VALUES (?, ?, ?)',
    );
    insert.run('checkout:ip:abc123', 1_766_227_200_000, 1);
    insert.run('checkout:global', 1_766_227_200_000, 0);

    expect(() => insert.run('checkout:ip:abc123', 1_766_227_260_000, 1)).toThrow(
      /UNIQUE constraint failed|PRIMARY KEY/,
    );
    expect(() => insert.run('checkout:ip:negative', 1_766_227_200_000, -1)).toThrow(
      /CHECK constraint failed/,
    );
    expect(() =>
      db
        .prepare('INSERT INTO rate_limit_counters (key, count) VALUES (?, ?)')
        .run('checkout:ip:missing-window', 1),
    ).toThrow(/NOT NULL constraint failed/);
    expect(() =>
      db
        .prepare('INSERT INTO rate_limit_counters (key, window_start, count) VALUES (?, ?, ?)')
        .run(null, 1_766_227_200_000, 1),
    ).toThrow(/NOT NULL constraint failed/);

    db.prepare('UPDATE rate_limit_counters SET count = count + 1 WHERE key = ?').run(
      'checkout:global',
    );
    expect(
      (
        db.prepare("SELECT count FROM rate_limit_counters WHERE key = 'checkout:global'").get() as {
          count: number;
        }
      ).count,
    ).toBe(1);
  });
});
