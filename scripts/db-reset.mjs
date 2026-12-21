import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const databasePath = process.env.DATABASE_PATH?.trim() || './data/store.db';
const resolvedDatabasePath = path.resolve(root, databasePath);

if (resolvedDatabasePath !== ':memory:') {
  for (const suffix of ['', '-wal', '-shm']) {
    rmSync(`${resolvedDatabasePath}${suffix}`, { force: true });
  }
  mkdirSync(path.dirname(resolvedDatabasePath), { recursive: true });
}

const tsxCli = path.join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs');

for (const script of ['src/db/migrate.ts', 'src/db/seed.ts']) {
  const result = spawnSync(process.execPath, [tsxCli, script], {
    cwd: root,
    env: process.env,
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`Database reset step failed (${script}) with exit code ${result.status}.`);
  }
}

console.log(`Database reset complete: ${databasePath}`);
