import { fileURLToPath } from 'node:url';
import {
  loadMigrations,
  migrate,
  pgDatabase,
  outboxEvents,
  processedEvents,
  type Db,
} from '@rentalos-website/db';
import * as schema from '@rentalos-website/db';
import { startPostgres, type TestPostgres } from '@rentalos-website/testing';
import { isNull } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { OutboxService } from './outbox.service.js';
import { OutboxPublisher } from './publisher.js';

// Real PostgreSQL (same image and init SQL as docker-compose.yml), app role, two concurrent runners.
// Needs Docker; run with `pnpm --filter @rentalos-website/api test:integration`.
let server: TestPostgres;
let migrator: pg.Pool;
let appPool: pg.Pool;
let db: Db;

beforeAll(async () => {
  server = await startPostgres();
  migrator = new pg.Pool({ connectionString: server.migrationUrl, max: 1 });
  await migrate(
    pgDatabase(migrator),
    loadMigrations(
      fileURLToPath(new URL('../../../../../packages/db/migrations', import.meta.url)),
    ),
  );
  appPool = new pg.Pool({ connectionString: server.appUrl, max: 8 });
  db = drizzle(appPool, { schema });
}, 180_000);

afterAll(async () => {
  await appPool?.end();
  await migrator?.end();
  await server?.stop();
});

describe('outbox on Docker Postgres', () => {
  it('two concurrent publishers handle every event exactly once', async () => {
    const outbox = new OutboxService();
    for (let i = 0; i < 20; i++)
      await outbox.add(db, { type: 'lead.created', actor: 'system', data: { i } });

    const handled: number[] = [];
    const make = () => {
      const p = new OutboxPublisher();
      p.register({
        name: 'crm',
        types: ['lead.created'],
        handle: async (e) => {
          await new Promise((r) => setTimeout(r, 5));
          handled.push((e.data as { i: number }).i);
        },
      });
      return p;
    };
    const [a, b] = await Promise.all([make().runOnce(db), make().runOnce(db)]);

    expect(a.failures).toEqual([]);
    expect(b.failures).toEqual([]);
    expect(a.published + b.published).toBe(20);
    expect([...handled].sort((x, y) => x - y)).toEqual(Array.from({ length: 20 }, (_, i) => i));
    expect(await db.select().from(processedEvents)).toHaveLength(20);
    expect(
      await db.select().from(outboxEvents).where(isNull(outboxEvents.publishedAt)),
    ).toHaveLength(0);
  });
});
