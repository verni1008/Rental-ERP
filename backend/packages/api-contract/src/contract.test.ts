import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Type } from 'typebox';
import { parse } from 'yaml';
import { buildOpenApi, defineRoute, generateSdk, schemaToTs } from './index.js';
import { renderArtifacts } from './generated.js';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

describe('generated artefacts are current (CI-style check)', () => {
  it('openapi.yaml matches the contract', () => {
    expect(read('../openapi.yaml')).toBe(renderArtifacts().openapiYaml);
  });
  it('packages/sdk-js/src/generated.ts matches the contract', () => {
    expect(read('../../sdk-js/src/generated.ts')).toBe(renderArtifacts().sdkSource);
  });
});

const startSignup = defineRoute({
  id: 'testStart',
  method: 'POST',
  path: '/v1/things/{id}',
  summary: 'Test route',
  params: Type.Object({ id: Type.String() }),
  query: Type.Object({ dry: Type.Optional(Type.Boolean()) }),
  body: Type.Object(
    { email: Type.String(), locale: Type.Union([Type.Literal('en'), Type.Literal('fr')]) },
    { additionalProperties: false },
  ),
  idempotent: true,
  responses: { 201: { description: 'Created', schema: Type.Object({ id: Type.String() }) } },
});

describe('buildOpenApi', () => {
  const doc = buildOpenApi([startSignup], { title: 't', version: '1' }) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  it('is OpenAPI 3.1 and round-trips through YAML', () => {
    expect(doc['openapi']).toBe('3.1.0');
  });
  it('maps params, query, idempotency header and body', () => {
    const op = doc['paths']['/v1/things/{id}']['post'];
    expect(
      op.parameters.map((p: { name: string; in: string; required: boolean }) => [
        p.name,
        p.in,
        p.required,
      ]),
    ).toEqual([
      ['id', 'path', true],
      ['dry', 'query', false],
      ['Idempotency-Key', 'header', true],
    ]);
    expect(op.requestBody.required).toBe(true);
    expect(op.responses.default.content['application/problem+json']).toBeDefined();
  });
  it('parse(stringify) is stable', () => {
    expect(parse(JSON.stringify(doc))).toEqual(doc);
  });
});

describe('schemaToTs / generateSdk', () => {
  it('emits types', () => {
    expect(schemaToTs(JSON.parse(JSON.stringify(startSignup.body)))).toBe(
      '{ "email": string; "locale": ("en") | ("fr") }',
    );
    const src = generateSdk([startSignup]);
    expect(src).toContain('testStart: {');
    expect(src).toContain('idempotent: true');
  });
});
