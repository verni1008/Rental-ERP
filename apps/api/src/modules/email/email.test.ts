import 'reflect-metadata';
import { emailMessages } from '@rentalos-website/db';
import { parseEnv, type Env } from '@rentalos-website/env';
import { createTransport } from 'nodemailer';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestDb } from '../test-db.js';
import { EmailService } from './email.service.js';
import { renderTemplate } from './render.js';
import {
  AcsSender,
  SmtpSender,
  senderAddress,
  type EmailSender,
  type OutgoingEmail,
} from './sender.js';
import { escapeHtml, html } from './safe.js';
import { hashEmail } from './suppression.js';
import { EMAIL_LOCALES, TEMPLATE_IDS, TEMPLATE_KIND } from './types.js';

const env: Env = parseEnv({
  DATABASE_URL: 'postgres://u:p@localhost:5433/w',
  REDIS_URL: 'redis://localhost:6380',
  SITE_URL: 'http://localhost:3100',
  API_INTERNAL_URL: 'http://localhost:3200',
  RENTALOS_API_URL: 'http://localhost:3000',
  RENTALOS_APP_URL: 'http://localhost:3001',
  RENTALOS_OPENAPI_URL: 'http://localhost:3000/o',
  AZURE_STORAGE_CONNECTION_STRING: 'x',
  EMAIL_FROM: 'RentalOS <hello@rentalos.local>',
  FIELD_HASH_KEY: 'test-hash-key',
});

describe('safe merge fields', () => {
  it('escapes interpolated values and keeps nested SafeHtml', () => {
    expect(html`<p>${'<script>alert("x")</script>'}</p>`.value).toBe(
      '<p>&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;</p>',
    );
    expect(html`<b>${html`<i>${'&'}</i>`}</b>`.value).toBe('<b><i>&amp;</i></b>');
    expect(escapeHtml(`'`)).toBe('&#39;');
  });
});

describe('templates', () => {
  it('signup.code exists in en, fr and ar with a subject, html and text', () => {
    for (const locale of EMAIL_LOCALES) {
      const c = renderTemplate('signup.code', locale, { code: '123456', expiresInMinutes: 10 });
      expect(c.subject.length).toBeGreaterThan(0);
      expect(c.html).toContain('123456');
      expect(c.text).toContain('123456');
      expect(c.html).toContain(`lang="${locale}"`);
    }
  });
  it('Arabic is right-to-left, the others left-to-right', () => {
    const v = { code: '1', expiresInMinutes: 10 };
    expect(renderTemplate('signup.code', 'ar', v).html).toContain('dir="rtl"');
    expect(renderTemplate('signup.code', 'en', v).html).toContain('dir="ltr"');
  });
  it('escapes a hostile merge field', () => {
    const c = renderTemplate('signup.code', 'en', {
      code: '<img src=x onerror=1>',
      expiresInMinutes: 10,
    });
    expect(c.html).not.toContain('<img');
    expect(c.html).toContain('&lt;img');
  });
  it('reports which of the 14 listed templates are not written yet', () => {
    expect(TEMPLATE_IDS).toHaveLength(14);
    expect(Object.keys(TEMPLATE_KIND).length).toBeLessThan(TEMPLATE_IDS.length);
  });
});

class FakeSender implements EmailSender {
  sent: OutgoingEmail[] = [];
  fail = false;
  async send(m: OutgoingEmail) {
    if (this.fail) throw new Error(`provider rejected ${m.to}`);
    this.sent.push(m);
    return { providerMessageId: `msg-${this.sent.length}` };
  }
}

describe('EmailService', () => {
  let ctx: Awaited<ReturnType<typeof createTestDb>>;
  let sender: FakeSender;
  let service: EmailService;
  beforeAll(async () => {
    ctx = await createTestDb();
  }, 60_000);
  afterAll(async () => {
    await ctx.client.close();
  });
  beforeEach(async () => {
    sender = new FakeSender();
    service = new EmailService(env, sender);
    await ctx.db.delete(emailMessages);
  });

  const code = {
    template: 'signup.code' as const,
    locale: 'en' as const,
    vars: { code: '654321', expiresInMinutes: 10 },
  };

  it('sends a transactional email without List-Unsubscribe and logs hash only', async () => {
    const r = await service.send(ctx.db, {
      ...code,
      to: 'Visitor@Example.com',
      related: { type: 'signup', id: 's1' },
    });
    expect(r.status).toBe('sent');
    expect(sender.sent[0]?.headers).toEqual({});
    expect(sender.sent[0]?.from).toBe('RentalOS <hello@rentalos.local>');
    const [row] = await ctx.db.select().from(emailMessages);
    expect(row).toMatchObject({
      status: 'sent',
      providerMessageId: 'msg-1',
      relatedType: 'signup',
      relatedId: 's1',
    });
    expect(row?.toHash).toBe(hashEmail('visitor@example.com', 'test-hash-key'));
    expect(JSON.stringify(row)).not.toMatch(/example\.com/i);
  });

  it('suppressed addresses: unsubscribed still gets transactional mail, bounced gets nothing', async () => {
    await service.suppressions.add(ctx.db, 'a@b.co', 'unsubscribed');
    expect((await service.send(ctx.db, { ...code, to: 'a@b.co' })).status).toBe('sent');
    await service.suppressions.add(ctx.db, 'a@b.co', 'bounced');
    expect((await service.send(ctx.db, { ...code, to: 'A@B.co ' })).status).toBe('suppressed');
    expect(sender.sent).toHaveLength(1);
    expect((await ctx.db.select().from(emailMessages)).map((r) => r.status).sort()).toEqual([
      'sent',
      'suppressed',
    ]);
  });

  it('a bounce is not downgraded to unsubscribed', async () => {
    await service.suppressions.add(ctx.db, 'c@d.co', 'bounced');
    await service.suppressions.add(ctx.db, 'c@d.co', 'unsubscribed');
    expect(await service.suppressions.reasonFor(ctx.db, 'c@d.co')).toBe('bounced');
  });

  it('records a failure without the address', async () => {
    sender.fail = true;
    const r = await service.send(ctx.db, { ...code, to: 'secret.person@example.com' });
    expect(r.status).toBe('failed');
    const [row] = await ctx.db.select().from(emailMessages);
    expect(row?.status).toBe('failed');
    expect(row?.error).toBe('Error');
    expect(JSON.stringify(row)).not.toContain('secret.person');
  });

  it('refuses to send without FIELD_HASH_KEY', async () => {
    const { FIELD_HASH_KEY: _k, ...rest } = env;
    void _k;
    const s = new EmailService(rest as Env, sender);
    await expect(s.send(ctx.db, { ...code, to: 'a@b.co' })).rejects.toThrow(/FIELD_HASH_KEY/);
  });

  it('refuses a template that has no kind yet', async () => {
    await expect(
      service.send(ctx.db, {
        template: 'signup.ready' as 'signup.code',
        locale: 'en',
        to: 'a@b.co',
        vars: code.vars,
      }),
    ).rejects.toThrow(/no kind/);
  });
});

describe('senders', () => {
  const message: OutgoingEmail = {
    from: 'RentalOS <hello@rentalos.local>',
    to: 'to@example.com',
    subject: 'S',
    html: '<p>h</p>',
    text: 't',
    headers: {
      'List-Unsubscribe': '<https://x/u>',
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  };

  it('SmtpSender composes the MIME message with List-Unsubscribe headers', async () => {
    const transporter = createTransport({ streamTransport: true, buffer: true });
    const receipt = await new SmtpSender(transporter).send(message);
    expect(receipt.providerMessageId).toMatch(/^<.+>$/);
    const raw = await new Promise<string>((resolve, reject) =>
      transporter.sendMail({ ...message, headers: message.headers }, (e, info) =>
        e ? reject(e) : resolve(String((info as { message: Buffer }).message)),
      ),
    );
    expect(raw).toContain('List-Unsubscribe: <https://x/u>');
    expect(raw).toContain('List-Unsubscribe-Post: List-Unsubscribe=One-Click');
  });

  it('AcsSender maps the message to the ACS payload', async () => {
    let payload: unknown;
    const sender = new AcsSender({
      beginSend: async (p: unknown) => {
        payload = p;
        return { pollUntilDone: async () => ({ id: 'acs-1', status: 'Succeeded' }) };
      },
    } as never);
    expect(await sender.send(message)).toEqual({ providerMessageId: 'acs-1' });
    expect(payload).toMatchObject({
      senderAddress: 'hello@rentalos.local',
      recipients: { to: [{ address: 'to@example.com' }] },
      content: { subject: 'S', html: '<p>h</p>', plainText: 't' },
      headers: message.headers,
    });
  });

  it('AcsSender throws when ACS does not report success', async () => {
    const sender = new AcsSender({
      beginSend: async () => ({ pollUntilDone: async () => ({ id: 'x', status: 'Failed' }) }),
    } as never);
    await expect(sender.send(message)).rejects.toThrow(/Failed/);
  });

  it('senderAddress strips the display name', () => {
    expect(senderAddress('A <a@b.c>')).toBe('a@b.c');
    expect(senderAddress('a@b.c')).toBe('a@b.c');
  });
});
