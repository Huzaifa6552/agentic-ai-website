import type { AppDatabase, AppOrm, AppTransaction } from '../client';

export type Queryable = AppDatabase | AppOrm | AppTransaction;

export function resolveOrm(db: Queryable): AppOrm | AppTransaction {
  if (typeof db === 'object' && db !== null && 'orm' in db) {
    return db.orm;
  }
  return db;
}
