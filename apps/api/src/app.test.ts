import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Controller, Get, Global, NotFoundException, Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ENV } from './config.js';
import { HealthModule, READINESS_CHECKS } from './health.js';
import { LoggingModule } from './logging.js';
import { ProblemDetailsFilter, ProblemException, toProblem } from './problem.js';
import { startTelemetry } from './telemetry.js';
import { parseEnv, type Env } from '@rentalos-website/env';

const env: Env = parseEnv({
  DATABASE_URL: 'postgres://u:p@localhost:5433/website',
  REDIS_URL: 'redis://localhost:6380',
  SITE_URL: 'http://localhost:3100',
  API_INTERNAL_URL: 'http://localhost:3200',
  RENTALOS_API_URL: 'http://localhost:3000',
  RENTALOS_APP_URL: 'http://localhost:3001',
  RENTALOS_OPENAPI_URL: 'http://localhost:3000/openapi.json',
  AZURE_STORAGE_CONNECTION_STRING: 'UseDevelopmentStorage=true',
  EMAIL_FROM: 'a@b.c',
  LOG_LEVEL: 'fatal',
});

@Controller('probe')
class ProbeController {
  @Get('missing')
  missing(): never {
    throw new NotFoundException();
  }
  @Get('coded')
  coded(): never {
    throw new ProblemException(409, 'signup_exists', 'Already registered');
  }
  @Get('boom')
  boom(): never {
    throw new Error('secret internal detail');
  }
}

let ready = true;

@Global()
@Module({
  providers: [
    { provide: ENV, useValue: env },
    {
      provide: READINESS_CHECKS,
      useValue: [
        async () => {
          if (!ready) throw new Error('down');
        },
      ],
    },
  ],
  exports: [ENV, READINESS_CHECKS],
})
class TestConfigModule {}

@Module({
  imports: [TestConfigModule, LoggingModule, HealthModule],
  controllers: [ProbeController],
  providers: [{ provide: APP_FILTER, useClass: ProblemDetailsFilter }],
})
class TestModule {}

let app: INestApplication;
let base: string;

beforeAll(async () => {
  const mod = await Test.createTestingModule({ imports: [TestModule] }).compile();
  app = mod.createNestApplication();
  await app.listen(0);
  base = await app.getUrl();
});
afterAll(async () => {
  await app.close();
});

describe('health', () => {
  it('live and ready return 200', async () => {
    expect((await fetch(`${base}/health/live`)).status).toBe(200);
    const r = await fetch(`${base}/health/ready`);
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ status: 'ok' });
  });
  it('ready returns a 503 problem when a check fails, live stays 200', async () => {
    ready = false;
    const r = await fetch(`${base}/health/ready`);
    expect(r.status).toBe(503);
    expect(r.headers.get('content-type')).toContain('application/problem+json');
    expect(((await r.json()) as { code: string }).code).toBe('not_ready');
    expect((await fetch(`${base}/health/live`)).status).toBe(200);
    ready = true;
  });
});

describe('request id', () => {
  it('creates one and echoes a valid incoming one', async () => {
    const a = await fetch(`${base}/health/live`);
    expect(a.headers.get('x-request-id')).toMatch(/^[0-9a-f-]{36}$/);
    const b = await fetch(`${base}/health/live`, { headers: { 'x-request-id': 'abc-123' } });
    expect(b.headers.get('x-request-id')).toBe('abc-123');
    const c = await fetch(`${base}/health/live`, {
      headers: { 'x-request-id': 'bad id with spaces' },
    });
    expect(c.headers.get('x-request-id')).not.toBe('bad id with spaces');
  });
});

describe('problem details (RFC 9457)', () => {
  it('maps 404 to a problem with a stable code', async () => {
    const r = await fetch(`${base}/probe/missing?email=a@b.c`);
    expect(r.status).toBe(404);
    expect(r.headers.get('content-type')).toContain('application/problem+json');
    expect(await r.json()).toEqual({
      type: 'about:blank',
      title: 'not found',
      status: 404,
      detail: 'Not Found',
      instance: '/probe/missing',
      code: 'not_found',
    });
  });
  it('uses a custom code', async () => {
    const body = await (await fetch(`${base}/probe/coded`)).json();
    expect(body).toMatchObject({
      status: 409,
      code: 'signup_exists',
      detail: 'Already registered',
    });
  });
  it('hides internal error details', async () => {
    const r = await fetch(`${base}/probe/boom`);
    expect(r.status).toBe(500);
    const text = await r.text();
    expect(text).not.toContain('secret internal detail');
    expect(JSON.parse(text).code).toBe('internal_error');
  });
  it('toProblem handles unknown routes', async () => {
    const r = await fetch(`${base}/nope`);
    expect(r.status).toBe(404);
    expect(((await r.json()) as { code: string }).code).toBe('not_found');
    expect(toProblem(new Error('x')).status).toBe(500);
  });
});

describe('telemetry', () => {
  it('does nothing without a connection string', async () => {
    expect(await startTelemetry(env)).toBe(false);
  });
});
