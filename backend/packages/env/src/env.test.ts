import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EnvError, parseEnv, parsePublicEnv, type EnvSource } from './index.js';

function parseDotenv(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const i = t.indexOf('=');
    out[t.slice(0, i)] = t.slice(i + 1);
  }
  return out;
}

const example = parseDotenv(
  readFileSync(new URL('../../../../.env.example', import.meta.url), 'utf8'),
);

const SECRETS: Record<string, string> = {
  REVALIDATE_SECRET: 'rv-SECRETVALUE-1',
  RENTALOS_WEBHOOK_SECRET: 'wh-SECRETVALUE-2',
  HELP_INDEX_SIGNING_KEY: 'hk-SECRETVALUE-3',
  FIELD_ENCRYPTION_KEY: 'fe-SECRETVALUE-4',
  FIELD_HASH_KEY: 'fh-SECRETVALUE-5',
  SIGNUP_TOKEN_SECRET: 'st-SECRETVALUE-6',
  TURNSTILE_SECRET_KEY: 'ts-SECRETVALUE-7',
  ENTRA_TENANT_ID: 'tenant',
  ENTRA_CLIENT_ID: 'client',
  ENTRA_CLIENT_SECRET: 'es-SECRETVALUE-8',
  STAFF_JWT_SECRET: 'sj-SECRETVALUE-9',
};

const withEnv = (extra: EnvSource): EnvSource => ({ ...example, ...extra });

describe('parseEnv', () => {
  it('parses .env.example and applies types', () => {
    const env = parseEnv(example);
    expect(env.SITE_PORT).toBe(3100);
    expect(env.PRICING_PUBLISHED).toBe(false);
    expect(env.SITE_LOCALES).toEqual(['en', 'fr', 'ar']);
    expect(env.SITE_MODE).toBe('early_access');
    expect(env.ENTRA_GROUP_ROLES).toEqual({});
    expect(env.AI_FEATURES_DISABLED).toEqual([]);
    expect(env.FIELD_ENCRYPTION_KEY).toBeUndefined();
  });

  it('covers every non-empty variable in .env.example', () => {
    const env = parseEnv(example) as Record<string, unknown>;
    const missing = Object.keys(example).filter((k) => example[k] !== '' && !(k in env));
    expect(missing).toEqual([]);
  });

  it('names a missing DATABASE_URL', () => {
    const rest = { ...example };
    delete rest['DATABASE_URL'];
    try {
      parseEnv(rest);
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(EnvError);
      expect((e as EnvError).variables).toContain('DATABASE_URL');
      expect((e as EnvError).message).toContain('DATABASE_URL');
    }
  });

  it('rejects a bad SITE_MODE', () => {
    expect(() => parseEnv(withEnv({ SITE_MODE: 'beta' }))).toThrow(/SITE_MODE/);
  });

  it('rejects an unknown locale; empty list falls back to the default', () => {
    expect(() => parseEnv(withEnv({ SITE_LOCALES: 'en,de' }))).toThrow(/SITE_LOCALES/);
    expect(parseEnv(withEnv({ SITE_LOCALES: '' })).SITE_LOCALES).toEqual(['en']);
  });

  it('coerces PRICING_PUBLISHED and rejects non-numeric ports', () => {
    expect(parseEnv(withEnv({ PRICING_PUBLISHED: 'true' })).PRICING_PUBLISHED).toBe(true);
    expect(() => parseEnv(withEnv({ SITE_PORT: 'abc' }))).toThrow(/SITE_PORT/);
  });

  it('rejects invalid ENTRA_GROUP_ROLES JSON', () => {
    expect(() => parseEnv(withEnv({ ENTRA_GROUP_ROLES: '{oops' }))).toThrow(/ENTRA_GROUP_ROLES/);
  });

  it('requires secrets in production, accepts them when present', () => {
    try {
      parseEnv(withEnv({ APP_ENV: 'production' }));
      expect.unreachable();
    } catch (e) {
      expect((e as EnvError).variables).toEqual(
        expect.arrayContaining(['FIELD_ENCRYPTION_KEY', 'STAFF_JWT_SECRET', 'FIELD_HASH_KEY']),
      );
    }
    expect(parseEnv(withEnv({ APP_ENV: 'production', ...SECRETS })).APP_ENV).toBe('production');
  });

  it('never leaks values in errors', () => {
    const leaky = withEnv({
      ...SECRETS,
      SITE_MODE: 'LEAKY-MODE-VALUE',
      SITE_PORT: 'LEAKY-PORT-VALUE',
      DATABASE_URL: 'mysql://user:LEAKY-PASSWORD@host/db',
    });
    for (const src of [leaky, { ...leaky, ENTRA_GROUP_ROLES: '{LEAKY-JSON' }]) {
      try {
        parseEnv(src);
        expect.unreachable();
      } catch (e) {
        expect((e as Error).message).not.toMatch(/LEAKY|SECRETVALUE/);
      }
    }
    try {
      parseEnv(withEnv({ APP_ENV: 'production', REVALIDATE_SECRET: 'rv-SECRETVALUE-1' }));
      expect.unreachable();
    } catch (e) {
      expect((e as Error).message).not.toMatch(/SECRETVALUE/);
    }
  });
});

describe('parsePublicEnv', () => {
  it('parses only public variables', () => {
    const pub = parsePublicEnv(example);
    expect(pub.SITE_LOCALES).toEqual(['en', 'fr', 'ar']);
    expect(pub.NEXT_PUBLIC_UMAMI_URL).toBe('http://localhost:3300');
    expect(Object.keys(pub)).not.toContain('DATABASE_URL');
  });

  it('fails on bad SITE_URL naming the variable', () => {
    expect(() => parsePublicEnv({ SITE_URL: 'not a url' })).toThrow(/SITE_URL/);
  });
});
