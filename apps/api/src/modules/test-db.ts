import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { loadMigrations, migrate, type Db, type SqlExecutor } from '@rentalos-website/db';
import { drizzle } from 'drizzle-orm/pglite';
import * as schema from '@rentalos-website/db';

const asExecutor = (db: Pick<PGlite, 'exec' | 'query'>): SqlExecutor => ({
  exec: async (sql) => {
    await db.exec(sql);
  },
  query: async <T extends object>(sql: string, params: readonly unknown[] = []) =>
    (await db.query<T>(sql, [...params])).rows,
});

/** In-process PostgreSQL with all migrations applied (the roles the migrations grant to must exist). */
export async function createTestDb(): Promise<{ db: Db; client: PGlite }> {
  const client = new PGlite();
  await client.exec('CREATE ROLE website_app LOGIN;');
  const files = loadMigrations(
    fileURLToPath(new URL('../../../../packages/db/migrations', import.meta.url)),
  );
  await migrate(
    {
      ...asExecutor(client),
      transaction: (work) => client.transaction((tx) => work(asExecutor(tx))),
    },
    files,
  );
  return { db: drizzle(client, { schema }), client };
}
