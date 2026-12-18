import { fileURLToPath } from 'node:url';
import { loadEnv } from '@rentalos-website/env';
import { createMigrationPool, pgDatabase } from './client.js';
import { loadMigrations, migrate } from './migrate.js';

const pool = createMigrationPool(loadEnv());
try {
  const files = loadMigrations(fileURLToPath(new URL('../migrations', import.meta.url)));
  const applied = await migrate(pgDatabase(pool), files);
  console.log(applied.length ? `applied: ${applied.join(', ')}` : 'no pending migrations');
} finally {
  await pool.end();
}
