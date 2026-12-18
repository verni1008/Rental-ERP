import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import type * as schema from './schema.js';

/**
 * Any Drizzle PostgreSQL database or transaction over this schema (node-postgres at runtime,
 * PGlite in tests). Pass a transaction to make several writes atomic.
 */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
