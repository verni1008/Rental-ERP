import 'reflect-metadata';
import { Controller, Global, Module, type INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { defineRoute } from '@rentalos-website/api-contract';
import { Type } from 'typebox';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ProblemDetailsFilter } from '../problem.js';
import { ContractInput, ContractRoute } from './contract.js';
import { ContractModule } from './contract.module.js';
import { compileRoute, strictify, validateRequest, type Validated } from './validation.js';

const createThing = defineRoute({
  id: 'testCreateThing',
  method: 'POST',
  path: '/v1/things/{id}',
  summary: 'Test route',
  params: Type.Object({ id: Type.Integer({ minimum: 1 }) }),
  query: Type.Object({ dry: Type.Optional(Type.Boolean()) }),
  body: Type.Object({
    email: Type.String({ format: 'email' }),
    locale: Type.Union([Type.Literal('en'), Type.Literal('fr'), Type.Literal('ar')]),
    nested: Type.Optional(Type.Object({ n: Type.Integer() })),
  }),
  idempotent: true,
  responses: { 201: { description: 'Created', schema: Type.Object({ n: Type.Integer() }) } },
});

const SECRET = 'TOP-SECRET-VALUE-123';

describe('validateRequest', () => {
  const ok = {
    params: { id: '7' },
    query: { dry: 'true' },
    body: { email: 'a@b.co', locale: 'en' },
  };

  it('coerces path and query strings but not body values', () => {
    const r = validateRequest(createThing, ok);
    expect(r).toEqual({
      ok: true,
      value: { params: { id: 7 }, query: { dry: true }, body: ok.body },
    });
    const bad = validateRequest(createThing, {
      ...ok,
      body: { email: 'a@b.co', locale: 'en', nested: { n: '5' } },
    });
    expect(bad.ok).toBe(false);
  });

  it('rejects unknown fields at every level and in query', () => {
    const r = validateRequest(createThing, {
      params: { id: '7' },
      query: { extra: '1' },
      body: { email: 'a@b.co', locale: 'en', admin: true, nested: { n: 1, z: 2 } },
    });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      const paths = r.errors.map((e) => `${e.in}:${e.path}`).sort();
      expect(paths).toEqual(['body:/admin', 'body:/nested/z', 'query:/extra']);
      expect(r.errors.every((e) => e.code === 'additionalProperties')).toBe(true);
    }
  });

  it('reports every problem, never the submitted values', () => {
    const r = validateRequest(createThing, {
      params: { id: 'abc' },
      query: {},
      body: { email: SECRET, locale: SECRET },
    });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.length).toBeGreaterThanOrEqual(3);
      expect(JSON.stringify(r.errors)).not.toContain(SECRET);
    }
  });

  it('requires a body when the contract has one', () => {
    const r = validateRequest(createThing, { params: { id: '1' }, query: {}, body: undefined });
    expect(r).toMatchObject({ ok: false, errors: [{ in: 'body', code: 'required' }] });
  });

  it('compiles once per route', () => {
    expect(compileRoute(createThing)).toBe(compileRoute(createThing));
  });

  it('strictify leaves explicit additionalProperties and records alone', () => {
    const s = strictify(
      JSON.parse(
        JSON.stringify(
          Type.Object({
            open: Type.Object({}, { additionalProperties: true }),
            map: Type.Record(Type.String(), Type.String()),
          }),
        ),
      ),
    ) as {
      additionalProperties: boolean;
      properties: Record<string, { additionalProperties?: unknown; patternProperties?: unknown }>;
    };
    expect(s.additionalProperties).toBe(false);
    expect(s.properties['open']?.additionalProperties).toBe(true);
    expect(s.properties['map']?.additionalProperties).toBeUndefined();
  });
});

let handlerCalls = 0;
let failNext = false;
let delayMs = 0;

@Controller()
class ThingController {
  @ContractRoute(createThing)
  async create(@ContractInput() input: Validated): Promise<{ n: number }> {
    handlerCalls += 1;
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
    if (failNext) {
      failNext = false;
      throw new Error('boom');
    }
    return { n: handlerCalls * 100 + Number(input.params['id']) };
  }
}

@Global()
@Module({ providers: [{ provide: APP_FILTER, useClass: ProblemDetailsFilter }] })
class FilterModule {}

@Module({ imports: [FilterModule, ContractModule], controllers: [ThingController] })
class TestModule {}

let app: INestApplication;
let base: string;
const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
const good = { email: 'a@b.co', locale: 'fr' };

beforeAll(async () => {
  const mod = await Test.createTestingModule({ imports: [TestModule] }).compile();
  app = mod.createNestApplication();
  await app.listen(0);
  base = await app.getUrl();
});
afterAll(async () => {
  await app.close();
});

describe('contract-bound route', () => {
  it('uses method, path and status from the contract', async () => {
    const r = await post('/v1/things/5', good, { 'idempotency-key': 'k-basic' });
    expect(r.status).toBe(201);
    expect(await r.json()).toEqual({ n: handlerCalls * 100 + 5 });
  });

  it('requires an Idempotency-Key', async () => {
    const r = await post('/v1/things/5', good);
    expect(r.status).toBe(400);
    expect(r.headers.get('content-type')).toContain('application/problem+json');
    expect(((await r.json()) as { code: string }).code).toBe('idempotency_key_required');
    const bad = await post('/v1/things/5', good, { 'idempotency-key': 'has space' });
    expect(((await bad.json()) as { code: string }).code).toBe('idempotency_key_invalid');
  });

  it('answers 422 validation_failed with field errors and no values', async () => {
    const r = await post(
      '/v1/things/x',
      { email: SECRET, locale: 'en', admin: 1 },
      { 'idempotency-key': 'k-invalid' },
    );
    expect(r.status).toBe(422);
    const text = await r.text();
    expect(text).not.toContain(SECRET);
    const body = JSON.parse(text) as { code: string; errors: { in: string; path: string }[] };
    expect(body.code).toBe('validation_failed');
    expect(body.errors.map((e) => `${e.in}:${e.path}`).sort()).toEqual([
      'body:/admin',
      'body:/email',
      'params:/id',
    ]);
  });

  it('does not use up a key on an invalid request', async () => {
    const bad = await post(
      '/v1/things/1',
      { email: 'nope', locale: 'en' },
      { 'idempotency-key': 'k-after-invalid' },
    );
    expect(bad.status).toBe(422);
    const okR = await post('/v1/things/1', good, { 'idempotency-key': 'k-after-invalid' });
    expect(okR.status).toBe(201);
  });

  it('replays the original response for the same key and request', async () => {
    const before = handlerCalls;
    const a = await post('/v1/things/9', good, { 'idempotency-key': 'k-replay' });
    const b = await post(
      '/v1/things/9',
      { locale: 'fr', email: 'a@b.co' },
      { 'idempotency-key': 'k-replay' },
    );
    expect(a.status).toBe(201);
    expect(b.status).toBe(201);
    expect(await b.json()).toEqual(await a.json());
    expect(b.headers.get('idempotency-replayed')).toBe('true');
    expect(a.headers.get('idempotency-replayed')).toBeNull();
    expect(handlerCalls).toBe(before + 1);
  });

  it('answers 422 idempotency_key_reuse for a different request with the same key', async () => {
    await post('/v1/things/9', good, { 'idempotency-key': 'k-reuse' });
    const r = await post(
      '/v1/things/9',
      { ...good, locale: 'ar' },
      { 'idempotency-key': 'k-reuse' },
    );
    expect(r.status).toBe(422);
    expect(((await r.json()) as { code: string }).code).toBe('idempotency_key_reuse');
  });

  it('does not store failures: the key can be retried', async () => {
    failNext = true;
    const a = await post('/v1/things/2', good, { 'idempotency-key': 'k-fail' });
    expect(a.status).toBe(500);
    const b = await post('/v1/things/2', good, { 'idempotency-key': 'k-fail' });
    expect(b.status).toBe(201);
  });

  it('answers 409 while the first request is still running', async () => {
    delayMs = 200;
    const first = post('/v1/things/3', good, { 'idempotency-key': 'k-race' });
    await new Promise((r) => setTimeout(r, 50));
    const second = await post('/v1/things/3', good, { 'idempotency-key': 'k-race' });
    expect(second.status).toBe(409);
    expect(((await second.json()) as { code: string }).code).toBe('idempotency_in_progress');
    expect((await first).status).toBe(201);
    delayMs = 0;
  });

  it('rejects malformed JSON as a problem', async () => {
    const r = await fetch(`${base}/v1/things/1`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'idempotency-key': 'k-json' },
      body: '{oops',
    });
    expect(r.status).toBe(400);
    expect(r.headers.get('content-type')).toContain('application/problem+json');
  });
});
