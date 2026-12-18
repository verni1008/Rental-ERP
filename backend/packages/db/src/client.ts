import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import type { Env } from '@rentalos-website/env';
import * as schema from './schema.js';
import type { Database, SqlExecutor } from './migrate.js';

function executor(client: pg.Pool | pg.PoolClient): SqlExecutor {
  return {
    async exec(sql) {
      await client.query(sql);
    },
    async query<T extends object>(sql: string, params: readonly unknown[] = []) {
      return (await client.query(sql, [...params])).rows as T[];
    },
  };
}

/** Adapts a `pg` pool to the migration runner's Database interface. */
export function pgDatabase(pool: pg.Pool): Database {
  return {
    ...executor(pool),
    async transaction(work) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await work(executor(client));
        await client.query('COMMIT');
        return result;
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },
  };
}

/** Runtime connection: the `website_app` role (DATABASE_URL). Cannot change or delete audit_log rows. */
export function createAppDb(env: Pick<Env, 'DATABASE_URL' | 'DATABASE_POOL_MAX'>) {
  const pool = new pg.Pool({ connectionString: env.DATABASE_URL, max: env.DATABASE_POOL_MAX });
  return { pool, db: drizzle(pool, { schema }) };
}

/** Migration connection: the `website_migrator` role (DATABASE_MIGRATION_URL). Used only by `migrate`. */
export function createMigrationPool(env: Pick<Env, 'DATABASE_MIGRATION_URL'>): pg.Pool {
  if (!env.DATABASE_MIGRATION_URL)
    throw new Error('DATABASE_MIGRATION_URL is required to run migrations');
  return new pg.Pool({ connectionString: env.DATABASE_MIGRATION_URL, max: 1 });
}
