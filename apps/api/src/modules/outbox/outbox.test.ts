import { outboxEvents, processedEvents } from '@rentalos-website/db';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestDb } from '../test-db.js';
import { OutboxService } from './outbox.service.js';
import { OutboxPublisher, type OutboxEvent } from './publisher.js';

describe('outbox', () => {
  let ctx: Awaited<ReturnType<typeof createTestDb>>;
  const outbox = new OutboxService();
  let publisher: OutboxPublisher;

  beforeAll(async () => {
    ctx = await createTestDb();
  }, 60_000);
  afterAll(async () => {
    await ctx.client.close();
  });
  beforeEach(async () => {
    await ctx.db.delete(outboxEvents);
    publisher = new OutboxPublisher();
  });

  const add = (type: string, data: Record<string, unknown> = {}) =>
    outbox.add(ctx.db, { type, actor: 'system', data });

  it('writes the event with the state change, and not when the change rolls back', async () => {
    await expect(
      ctx.db.transaction(async (tx) => {
        await outbox.add(tx, { type: 'lead.created', actor: 'system' });
        throw new Error('rollback');
      }),
    ).rejects.toThrow('rollback');
    expect(await ctx.db.select().from(outboxEvents)).toHaveLength(0);
    await ctx.db.transaction(async (tx) => {
      await outbox.add(tx, { type: 'lead.created', actor: 'system', data: { leadId: 'l1' } });
    });
    expect(await ctx.db.select().from(outboxEvents)).toHaveLength(1);
  });

  it('rejects malformed event types', async () => {
    await expect(add('Lead Created')).rejects.toThrow(/event type/);
  });

  it('delivers each event once per consumer, in order, and marks it published', async () => {
    const seen: string[] = [];
    publisher.register({
      name: 'crm',
      types: ['lead.created'],
      handle: async (e) => void seen.push(`crm:${(e.data as { n: number }).n}`),
    });
    publisher.register({
      name: 'email',
      types: '*',
      handle: async (e) => void seen.push(`email:${e.type}`),
    });
    await add('lead.created', { n: 1 });
    await add('lead.updated', { n: 2 });
    await add('lead.created', { n: 3 });

    expect(await publisher.runOnce(ctx.db)).toEqual({ published: 3, failures: [] });
    expect(seen).toEqual([
      'crm:1',
      'email:lead.created',
      'email:lead.updated',
      'crm:3',
      'email:lead.created',
    ]);
    expect(await publisher.runOnce(ctx.db)).toEqual({ published: 0, failures: [] });
    expect(seen).toHaveLength(5);
  });

  it('never runs a consumer twice for the same event, even if the event is re-published', async () => {
    let calls = 0;
    publisher.register({ name: 'crm', types: '*', handle: async () => void (calls += 1) });
    const id = await add('lead.created');
    await publisher.runOnce(ctx.db);
    await ctx.db.update(outboxEvents).set({ publishedAt: null }).where(eq(outboxEvents.id, id));
    expect(await publisher.runOnce(ctx.db)).toMatchObject({ published: 1 });
    expect(calls).toBe(1);
  });

  it('a failing consumer rolls back that event, leaves it unpublished and is retried', async () => {
    let fail = true;
    const effects: string[] = [];
    publisher.register({
      name: 'crm',
      types: '*',
      handle: async (e: OutboxEvent, tx) => {
        await tx
          .insert(outboxEvents)
          .values({
            id: `00000000-0000-7000-8000-00000000000${effects.length}`,
            type: 'side.effect',
            actor: 'system',
          });
        effects.push(e.id);
        if (fail) throw new Error('crm down');
      },
    });
    const id = await add('lead.created');
    const first = await publisher.runOnce(ctx.db);
    expect(first).toEqual({
      published: 0,
      failures: [{ eventId: id, consumer: 'crm', error: 'crm down' }],
    });
    expect(await ctx.db.select().from(processedEvents)).toHaveLength(0);
    expect(
      await ctx.db.select().from(outboxEvents).where(eq(outboxEvents.type, 'side.effect')),
    ).toHaveLength(0);

    fail = false;
    expect(await publisher.runOnce(ctx.db)).toMatchObject({ published: 1, failures: [] });
  });

  it('one failing event does not block the next', async () => {
    publisher.register({
      name: 'crm',
      types: '*',
      handle: async (e) => {
        if ((e.data as { bad?: boolean }).bad) throw new Error('bad event');
      },
    });
    await add('lead.created', { bad: true });
    await add('lead.created', { ok: true });
    const r = await publisher.runOnce(ctx.db);
    expect(r.published).toBe(1);
    expect(r.failures).toHaveLength(1);
  });

  it('rejects duplicate consumer names', () => {
    publisher.register({ name: 'a', types: '*', handle: async () => {} });
    expect(() => publisher.register({ name: 'a', types: '*', handle: async () => {} })).toThrow(
      /Duplicate/,
    );
  });
});
