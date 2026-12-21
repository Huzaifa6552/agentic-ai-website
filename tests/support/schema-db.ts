import Database from 'better-sqlite3';
import { generateSQLiteDrizzleJson, generateSQLiteMigration } from 'drizzle-kit/api';
import * as schema from '@/db/schema';

export interface ColumnInfo {
  name: string;
  type: string;
  notNull: boolean;
  defaultValue: string | null;
  primaryKeyPosition: number;
}

export interface ForeignKeyInfo {
  from: string;
  table: string;
  to: string;
  onDelete: string;
}

export interface IndexInfo {
  name: string;
  unique: boolean;
  columns: string[];
  sql: string | null;
}

export async function createSchemaDatabase(): Promise<Database.Database> {
  const database = new Database(':memory:');
  database.pragma('foreign_keys = ON');

  const empty = await generateSQLiteDrizzleJson({});
  const current = await generateSQLiteDrizzleJson(schema);
  const statements = await generateSQLiteMigration(empty, current);

  for (const statement of statements) {
    if (statement.trim()) database.exec(statement);
  }

  return database;
}

export function getColumns(db: Database.Database, table: string): ColumnInfo[] {
  const rows = db.prepare(`PRAGMA table_info("${table}")`).all() as Array<{
    name: string;
    type: string;
    notnull: number;
    dflt_value: string | null;
    pk: number;
  }>;
  return rows.map((row) => ({
    name: row.name,
    type: row.type.toLowerCase(),
    notNull: row.notnull === 1,
    defaultValue: row.dflt_value,
    primaryKeyPosition: row.pk,
  }));
}

export function getForeignKeys(db: Database.Database, table: string): ForeignKeyInfo[] {
  const rows = db.prepare(`PRAGMA foreign_key_list("${table}")`).all() as Array<{
    table: string;
    from: string;
    to: string;
    on_delete: string;
  }>;
  return rows.map((row) => ({
    from: row.from,
    table: row.table,
    to: row.to,
    onDelete: row.on_delete.toUpperCase(),
  }));
}

export function getIndexes(db: Database.Database, table: string): IndexInfo[] {
  const indexes = db.prepare(`PRAGMA index_list("${table}")`).all() as Array<{
    name: string;
    unique: number;
  }>;
  return indexes.map((index) => {
    const columns = (
      db.prepare(`PRAGMA index_info("${index.name}")`).all() as Array<{ name: string }>
    ).map((column) => column.name);
    const sqlRow = db
      .prepare("SELECT sql FROM sqlite_master WHERE type = 'index' AND name = ?")
      .get(index.name) as { sql: string | null } | undefined;
    return {
      name: index.name,
      unique: index.unique === 1,
      columns,
      sql: sqlRow?.sql ?? null,
    };
  });
}

export function getTableSql(db: Database.Database, table: string): string {
  const row = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?")
    .get(table) as { sql: string } | undefined;
  return row?.sql ?? '';
}

export function tableExists(db: Database.Database, table: string): boolean {
  const row = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
    .get(table);
  return Boolean(row);
}

export function hasIndex(
  db: Database.Database,
  table: string,
  columns: string[],
  unique: boolean,
): boolean {
  return getIndexes(db, table).some(
    (index) =>
      index.unique === unique &&
      index.columns.length === columns.length &&
      index.columns.every((column, position) => column === columns[position]),
  );
}
