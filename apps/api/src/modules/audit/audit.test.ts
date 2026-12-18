import { auditLog } from '@rentalos-website/db';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb } from '../test-db.js';
import { AuditService } from './audit.service.js';
import { redact, REDACTED } from './redact.js';

describe('redact', () => {
  it('replaces secrets, tokens, codes, handoff URLs and personal data, deeply', () => {
    const out = redact({
      status: 'verified',
      email: 'a@b.co',
      company: { name: 'Acme', country: 'AE', phone: '+971' },
      api_key: 'k',
      handoff_url_enc: 'x',
      code_hash: 'h',
      list: [{ token: 't', fine: 1 }],
    });
    expect(out).toEqual({
      status: 'verified',
      email: REDACTED,
      company: { name: REDACTED, country: 'AE', phone: REDACTED },
      api_key: REDACTED,
      handoff_url_enc: REDACTED,
      code_hash: REDACTED,
      list: [{ token: REDACTED, fine: 1 }],
    });
  });
  it('leaves scalars alone', () => {
    expect(redact(null)).toBeNull();
    expect(redact(5)).toBe(5);
  });
});

describe('AuditService', () => {
  let ctx: Awaited<ReturnType<typeof createTestDb>>;
  const audit = new AuditService();
  const staff = '0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b';
  beforeAll(async () => {
    ctx = await createTestDb();
  }, 60_000);
  afterAll(async () => {
    await ctx.client.close();
  });

  it('writes a redacted entry', async () => {
    const id = await audit.record(ctx.db, {
      actor: staff,
      action: 'lead.status_changed',
      recordType: 'lead',
      recordId: 'l1',
      before: { status: 'new', email: 'a@b.co' },
      after: { status: 'contacted', email: 'a@b.co' },
    });
    const [row] = await ctx.db.select().from(auditLog);
    expect(row).toMatchObject({
      id,
      actor: staff,
      action: 'lead.status_changed',
      before: { status: 'new', email: REDACTED },
      after: { status: 'contacted', email: REDACTED },
    });
  });

  it('accepts the system and webhook actors, rejects anything else', async () => {
    await audit.record(ctx.db, {
      actor: 'system',
      action: 'signup.expired',
      recordType: 'signup',
      recordId: 's1',
    });
    await audit.record(ctx.db, {
      actor: 'rentalos_webhook',
      action: 'signup.activated',
      recordType: 'signup',
      recordId: 's1',
    });
    await expect(
      audit.record(ctx.db, { actor: 'bob', action: 'x.y', recordType: 'a', recordId: '1' }),
    ).rejects.toThrow(/actor/);
    await expect(
      audit.record(ctx.db, {
        actor: 'system',
        action: 'BadAction',
        recordType: 'a',
        recordId: '1',
      }),
    ).rejects.toThrow(/action/);
  });

  it('is atomic with the surrounding transaction', async () => {
    const before = (await ctx.db.select().from(auditLog)).length;
    await expect(
      ctx.db.transaction(async (tx) => {
        await audit.record(tx, {
          actor: 'system',
          action: 'lead.created',
          recordType: 'lead',
          recordId: 'l2',
        });
        throw new Error('state change failed');
      }),
    ).rejects.toThrow('state change failed');
    expect((await ctx.db.select().from(auditLog)).length).toBe(before);
  });
});
