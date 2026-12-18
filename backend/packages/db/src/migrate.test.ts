import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  checksumOf,
  loadMigrations,
  MigrationError,
  planMigrations,
  type MigrationFile,
} from './migrate.js';

const file = (id: string, sql: string): MigrationFile => ({ id, sql, checksum: checksumOf(sql) });

describe('planMigrations', () => {
  const a = file('0000_a', 'select 1');
  const b = file('0001_b', 'select 2');

  it('returns everything when nothing is applied, and nothing when all are', () => {
    expect(planMigrations([a, b], new Map())).toEqual([a, b]);
    expect(
      planMigrations(
        [a, b],
        new Map([
          [a.id, a.checksum],
          [b.id, b.checksum],
        ]),
      ),
    ).toEqual([]);
    expect(planMigrations([a, b], new Map([[a.id, a.checksum]]))).toEqual([b]);
  });

  it('refuses an edited applied migration', () => {
    expect(() => planMigrations([a, b], new Map([[a.id, 'different']]))).toThrow(
      /edited after it was applied/,
    );
  });

  it('refuses an applied migration missing from disk', () => {
    expect(() => planMigrations([a], new Map([['0009_gone', 'x']]))).toThrow(MigrationError);
  });

  it('refuses a later migration applied while an earlier one is pending', () => {
    expect(() => planMigrations([a, b], new Map([[b.id, b.checksum]]))).toThrow(
      /earlier one is not/,
    );
  });

  it('ignores line-ending differences in the checksum', () => {
    expect(checksumOf('a\r\nb')).toBe(checksumOf('a\nb'));
  });
});

describe('loadMigrations', () => {
  const dir = (names: string[]) => {
    const d = mkdtempSync(join(tmpdir(), 'mig-'));
    for (const n of names) writeFileSync(join(d, n), `-- ${n}`);
    return d;
  };

  it('loads in order', () => {
    expect(loadMigrations(dir(['0001_b.sql', '0000_a.sql'])).map((f) => f.id)).toEqual([
      '0000_a',
      '0001_b',
    ]);
  });
  it('rejects bad names and gaps', () => {
    expect(() => loadMigrations(dir(['init.sql']))).toThrow(/NNNN_name/);
    expect(() => loadMigrations(dir(['0000_a.sql', '0002_c.sql']))).toThrow(/contiguous/);
  });
  it('loads the real migrations folder', () => {
    const real = loadMigrations(
      new URL('../migrations', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'),
    );
    expect(real.map((f) => f.id)).toEqual(['0000_audit_log', '0001_outbox', '0002_email']);
  });
});
