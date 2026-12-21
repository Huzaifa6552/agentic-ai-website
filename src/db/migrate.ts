import { getServerEnv } from '../lib/env';
import { createDatabase, runMigrations } from './client';

const connection = createDatabase(getServerEnv().DATABASE_PATH);
try {
  runMigrations(connection);
  console.log('Database migrations applied.');
} finally {
  connection.close();
}
