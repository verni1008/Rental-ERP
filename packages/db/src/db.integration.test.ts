import { fileURLToPath } from 'node:url';
import { startPostgres, type TestPostgres } from '@rentalos-website/testing';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { pgDatabase } from './client.js';
import { newId } from './ids.js';
import { loadMigrations, migrate } from './migrate.js';

// Real PostgreSQL 16 + pgvector from the same image and init SQL as docker-compose.yml.
// Needs Docker; run with `pnpm --filter @rentalos-website/db test:integration`.
let db: TestPostgres;
let migrator: pg.Pool;
let app: pg.Pool;

beforeAll(async () => {
  db = await startPostgres();
  migrator = new pg.Pool({ connectionString: db.migrationUrl, max: 1 });
  app = new pg.Pool({ connectionString: db.appUrl, max: 1 });
}, 180_000);

afterAll(async () => {
  await migrator?.end();
  await app?.end();
  await db?.stop();
});

describe('database on Docker Postgres', () => {
  it('init SQL created the extensions', async () => {
    const r = await migrator.query<{ extname: string }>(
      `SELECT extname FROM pg_extension WHERE extname IN ('pg_trgm','vector')`,
    );
    expect(r.rows.map((x) => x.extname).sort()).toEqual(['pg_trgm', 'vector']);
  });

  it('migrates as website_migrator, twice', async () => {
    const files = loadMigrations(fileURLToPath(new URL('../migrations', import.meta.url)));
    expect(await migrate(pgDatabase(migrator), files)).toEqual([
      '0000_audit_log',
      '0001_outbox',
      '0002_email',
    ]);
    expect(await migrate(pgDatabase(migrator), files)).toEqual([]);
  });

  it('website_app can insert and read audit_log but not change it', async () => {
    const id = newId();
    await app.query(
      `INSERT INTO audit_log (id, actor, action, record_type, record_id) VALUES ($1, 'system', 'created', 'lead', 'l1')`,
      [id],
    );
    expect((await app.query('SELECT id FROM audit_log')).rows).toEqual([{ id }]);
    for (const sql of [
      `UPDATE audit_log SET action = 'x'`,
      'DELETE FROM audit_log',
      'TRUNCATE audit_log',
    ]) {
      await expect(app.query(sql)).rejects.toMatchObject({ code: '42501' });
    }
  });
});
