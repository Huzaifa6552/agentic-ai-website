import Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { getServerEnv } from '../lib/env';
import * as schema from './schema';

export type AppOrm = BetterSQLite3Database<typeof schema>;
export type AppTransaction = Parameters<Parameters<AppOrm['transaction']>[0]>[0];

export interface AppDatabase {
  sqlite: Database.Database;
  orm: AppOrm;
  close: () => void;
}

export const DEFAULT_MIGRATIONS_FOLDER = path.resolve(process.cwd(), 'drizzle');

function ensureDatabaseDirectory(databasePath: string): void {
  if (databasePath === ':memory:') return;
  const resolved = path.resolve(databasePath);
  mkdirSync(path.dirname(resolved), { recursive: true });
}

export function createDatabase(databasePath: string): AppDatabase {
  if (!databasePath.trim()) {
    throw new Error('A database path is required.');
  }

  ensureDatabaseDirectory(databasePath);
  const sqlite = new Database(databasePath);

  sqlite.pragma('foreign_keys = ON');
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('busy_timeout = 5000');
  sqlite.pragma('synchronous = NORMAL');

  const orm = drizzle(sqlite, { schema });

  return {
    sqlite,
    orm,
    close: () => {
      if (sqlite.open) sqlite.close();
    },
  };
}

export function runMigrations(
  connection: AppDatabase,
  migrationsFolder: string = DEFAULT_MIGRATIONS_FOLDER,
): void {
  migrate(connection.orm, { migrationsFolder });
}

export function withImmediateTransaction<T>(
  connection: AppDatabase,
  operation: (tx: AppTransaction) => T,
): T {
  return connection.orm.transaction((tx) => operation(tx), { behavior: 'immediate' });
}

let sharedDatabase: AppDatabase | null = null;

export function getDatabase(): AppDatabase {
  if (!sharedDatabase || !sharedDatabase.sqlite.open) {
    sharedDatabase = createDatabase(getServerEnv().DATABASE_PATH);
  }
  return sharedDatabase;
}

export function closeDatabase(): void {
  if (sharedDatabase) {
    sharedDatabase.close();
    sharedDatabase = null;
  }
}
