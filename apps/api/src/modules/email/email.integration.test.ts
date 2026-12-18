import 'reflect-metadata';
import { startMailpit, type TestMailpit } from '@rentalos-website/testing';
import { parseEnv } from '@rentalos-website/env';
import { createTransport } from 'nodemailer';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { renderTemplate } from './render.js';
import { SmtpSender } from './sender.js';

// A real SMTP server (Mailpit in Docker). Needs Docker; run with `pnpm --filter @rentalos-website/api test:integration`.
let mailpit: TestMailpit;
beforeAll(async () => {
  mailpit = await startMailpit();
}, 180_000);
afterAll(async () => {
  await mailpit?.stop();
});

describe('SMTP sender against Mailpit', () => {
  it('delivers a message with unsubscribe headers and an Arabic body', async () => {
    const env = parseEnv({
      DATABASE_URL: 'postgres://u:p@h:5433/w',
      REDIS_URL: 'redis://h:6380',
      SITE_URL: 'http://localhost:3100',
      API_INTERNAL_URL: 'http://localhost:3200',
      RENTALOS_API_URL: 'http://localhost:3000',
      RENTALOS_APP_URL: 'http://localhost:3001',
      RENTALOS_OPENAPI_URL: 'http://localhost:3000/o',
      AZURE_STORAGE_CONNECTION_STRING: 'x',
      EMAIL_FROM: 'RentalOS <hello@rentalos.local>',
      SMTP_HOST: mailpit.smtpHost,
      SMTP_PORT: String(mailpit.smtpPort),
    });
    const content = renderTemplate('signup.code', 'ar', { code: '424242', expiresInMinutes: 10 });
    const sender = new SmtpSender(
      createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT, secure: false }),
    );
    await sender.send({
      from: env.EMAIL_FROM,
      to: 'visitor@example.com',
      subject: content.subject,
      html: content.html,
      text: content.text,
      headers: {
        'List-Unsubscribe': '<https://example.com/u/abc>',
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
    });

    const list = (await (await fetch(`${mailpit.apiUrl}/api/v1/messages`)).json()) as {
      messages: { ID: string; Subject: string }[];
    };
    expect(list.messages).toHaveLength(1);
    const first = list.messages[0];
    expect(first?.Subject).toBe(content.subject);
    const headers = (await (
      await fetch(`${mailpit.apiUrl}/api/v1/message/${first?.ID}/headers`)
    ).json()) as Record<string, string[]>;
    expect(headers['List-Unsubscribe']).toEqual(['<https://example.com/u/abc>']);
    expect(headers['List-Unsubscribe-Post']).toEqual(['List-Unsubscribe=One-Click']);
    const message = (await (
      await fetch(`${mailpit.apiUrl}/api/v1/message/${first?.ID}`)
    ).json()) as { HTML: string; To: { Address: string }[] };
    expect(message.HTML).toContain('dir="rtl"');
    expect(message.HTML).toContain('424242');
    expect(message.To[0]?.Address).toBe('visitor@example.com');
  });
});
