import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createDatabase, runMigrations, type AppDatabase } from '@/db/client';

export interface TestDatabase {
  connection: AppDatabase;
  databasePath: string;
  tempDirectory: string;
  cleanup: () => void;
}

export function createTestDatabase(): TestDatabase {
  const tempDirectory = mkdtempSync(join(tmpdir(), 'fashion-store-test-'));
  const databasePath = join(tempDirectory, 'test.db');
  const connection = createDatabase(databasePath);
  runMigrations(connection);

  return {
    connection,
    databasePath,
    tempDirectory,
    cleanup: () => {
      if (connection.sqlite.open) connection.close();
      rmSync(tempDirectory, { recursive: true, force: true });
    },
  };
}
