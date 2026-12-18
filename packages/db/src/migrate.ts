import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** The few database operations the runner needs; implemented for `pg` here and for PGlite in tests. */
export interface SqlExecutor {
  /** Runs one or more statements, no parameters. */
  exec(sql: string): Promise<void>;
  query<T extends object = Record<string, unknown>>(
    sql: string,
    params?: readonly unknown[],
  ): Promise<T[]>;
}

export interface Database extends SqlExecutor {
  transaction<T>(work: (tx: SqlExecutor) => Promise<T>): Promise<T>;
}

export interface MigrationFile {
  id: string; // file name without .sql, e.g. 0000_audit_log
  sql: string;
  checksum: string;
}

export class MigrationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MigrationError';
  }
}

const FILE = /^(\d{4})_[a-z0-9_]+\.sql$/;
/** Arbitrary constant so two runners never migrate at the same time. */
const LOCK_KEY = 727_001_001;

export const checksumOf = (sql: string): string =>
  createHash('sha256').update(sql.replace(/\r\n/g, '\n')).digest('hex');

/** Reads `NNNN_name.sql` files in order; numbers must run 0000, 0001, ... without gaps. */
export function loadMigrations(dir: string): MigrationFile[] {
  const names = readdirSync(dir)
    .filter((n) => n.endsWith('.sql'))
    .sort();
  return names.map((name, index) => {
    const match = FILE.exec(name);
    if (!match) throw new MigrationError(`Migration file name must be NNNN_name.sql: ${name}`);
    if (Number(match[1]) !== index)
      throw new MigrationError(
        `Migration numbering must be contiguous from 0000; found ${name} at position ${index}`,
      );
    const sql = readFileSync(join(dir, name), 'utf8');
    return { id: name.slice(0, -4), sql, checksum: checksumOf(sql) };
  });
}

/** Decides what to run. Applied migrations are immutable: any difference is an error (RULES.md). */
export function planMigrations(
  files: readonly MigrationFile[],
  applied: ReadonlyMap<string, string>,
): MigrationFile[] {
  const known = new Set(files.map((f) => f.id));
  for (const id of applied.keys()) {
    if (!known.has(id))
      throw new MigrationError(`Applied migration ${id} is missing from the migrations folder`);
  }
  const pending: MigrationFile[] = [];
  for (const file of files) {
    const done = applied.get(file.id);
    if (done === undefined) {
      pending.push(file);
    } else {
      if (done !== file.checksum)
        throw new MigrationError(
          `Migration ${file.id} was edited after it was applied; add a new migration instead`,
        );
      if (pending.length)
        throw new MigrationError(`Migration ${file.id} is applied but an earlier one is not`);
    }
  }
  return pending;
}

/**
 * Applies all pending migrations in one transaction, under an advisory lock, so a failure leaves
 * nothing half applied and two runners cannot race. Returns the ids applied.
 */
export function migrate(db: Database, files: readonly MigrationFile[]): Promise<string[]> {
  return db.transaction(async (tx) => {
    await tx.query('SELECT pg_advisory_xact_lock($1)', [LOCK_KEY]);
    await tx.exec(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
         id text PRIMARY KEY,
         checksum text NOT NULL,
         applied_at timestamptz NOT NULL DEFAULT now()
       )`,
    );
    const rows = await tx.query<{ id: string; checksum: string }>(
      'SELECT id, checksum FROM schema_migrations',
    );
    const pending = planMigrations(files, new Map(rows.map((r) => [r.id, r.checksum])));
    for (const file of pending) {
      await tx.exec(file.sql);
      await tx.query('INSERT INTO schema_migrations (id, checksum) VALUES ($1, $2)', [
        file.id,
        file.checksum,
      ]);
    }
    return pending.map((f) => f.id);
  });
}
