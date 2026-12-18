import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { newId } from './ids.js';
import { loadMigrations, migrate, type Database, type SqlExecutor } from './migrate.js';

// Real Postgres (PGlite, in-process) with the two roles and default privileges that
// infra/docker/postgres-init.sql creates, so the grants are genuinely enforced.
const pg = new PGlite();
const asExecutor = (db: Pick<PGlite, 'exec' | 'query'>): SqlExecutor => ({
  exec: async (sql) => {
    await db.exec(sql);
  },
  query: async <T extends object>(sql: string, params: readonly unknown[] = []) =>
    (await db.query<T>(sql, [...params])).rows,
});
const database: Database = {
  ...asExecutor(pg),
  transaction: (work) => pg.transaction((tx) => work(asExecutor(tx))),
};
const files = loadMigrations(fileURLToPath(new URL('../migrations', import.meta.url)));

beforeAll(async () => {
  await pg.exec(`
    CREATE ROLE website_migrator LOGIN;
    CREATE ROLE website_app LOGIN;
    ALTER SCHEMA public OWNER TO website_migrator;
    GRANT USAGE ON SCHEMA public TO website_app;
    ALTER DEFAULT PRIVILEGES FOR ROLE website_migrator IN SCHEMA public
      GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO website_app;
    SET ROLE website_migrator;
  `);
}, 60_000);
afterAll(async () => {
  await pg.close();
});

const insert = (id: string) =>
  pg.query(
    `INSERT INTO audit_log (id, actor, action, record_type, record_id, after) VALUES ($1, 'system', 'created', 'lead', 'l1', '{"a":1}')`,
    [id],
  );

describe('migration runner on PostgreSQL', () => {
  it('applies pending migrations, then is a no-op', async () => {
    expect(await migrate(database, files)).toEqual(['0000_audit_log', '0001_outbox', '0002_email']);
    expect(await migrate(database, files)).toEqual([]);
    const rows = await pg.query<{ id: string }>('SELECT id FROM schema_migrations');
    expect(rows.rows.map((r) => r.id)).toEqual(['0000_audit_log', '0001_outbox', '0002_email']);
  });

  it('rolls back everything when a migration fails', async () => {
    const bad = [
      ...files,
      {
        id: '0003_bad',
        sql: 'CREATE TABLE t1 (x int); SELECT * FROM does_not_exist;',
        checksum: 'x',
      },
    ];
    await expect(migrate(database, bad)).rejects.toThrow();
    const t = await pg.query(`SELECT to_regclass('t1') AS t`);
    expect((t.rows[0] as { t: unknown }).t).toBeNull();
    expect((await pg.query('SELECT count(*)::int AS n FROM schema_migrations')).rows[0]).toEqual({
      n: 3,
    });
  });

  it('refuses an applied migration that was edited', async () => {
    const edited = files.map((f) => ({ ...f, checksum: 'tampered' }));
    await expect(migrate(database, edited)).rejects.toThrow(/edited after it was applied/);
  });
});

describe('audit_log is append-only for the app role', () => {
  it('the migrator created it; the app role can insert and read', async () => {
    await pg.exec('RESET ROLE; SET ROLE website_app;');
    const id = newId();
    await insert(id);
    const rows = await pg.query<{ id: string }>('SELECT id FROM audit_log');
    expect(rows.rows.map((r) => r.id)).toEqual([id]);
  });

  it.each([
    ['UPDATE', `UPDATE audit_log SET action = 'x'`],
    ['DELETE', `DELETE FROM audit_log`],
    ['TRUNCATE', `TRUNCATE audit_log`],
    ['DROP', `DROP TABLE audit_log`],
  ])('the app role cannot %s', async (_name, sql) => {
    await pg.exec('RESET ROLE; SET ROLE website_app;');
    await expect(pg.exec(sql)).rejects.toThrow(/permission denied|must be owner/);
  });

  it('the app role cannot read or change migration bookkeeping', async () => {
    await pg.exec('RESET ROLE; SET ROLE website_app;');
    await expect(pg.query('SELECT * FROM schema_migrations')).rejects.toThrow(/permission denied/);
  });

  it('control: a normal table gets full DML for the app role, so the denials above come from the migration', async () => {
    await pg.exec(
      'RESET ROLE; SET ROLE website_migrator; CREATE TABLE control_t (x int); SET ROLE website_app;',
    );
    await pg.exec(
      'INSERT INTO control_t VALUES (1); UPDATE control_t SET x = 2; DELETE FROM control_t;',
    );
    await pg.exec('RESET ROLE; SET ROLE website_migrator; DROP TABLE control_t;');
  });

  it('uses uuid v7 ids', () => {
    expect(newId()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });
});
