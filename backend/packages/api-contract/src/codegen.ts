import type { TSchema } from 'typebox';
import { ProblemDetailsSchema } from './problem.js';
import type { RouteDef } from './route.js';

type Json = Record<string, unknown>;

/** Emits a TypeScript type for the JSON Schema subset TypeBox produces. */
export function schemaToTs(schema: Json): string {
  if ('const' in schema) return JSON.stringify(schema['const']);
  if (Array.isArray(schema['enum']))
    return (schema['enum'] as unknown[]).map((v) => JSON.stringify(v)).join(' | ');
  for (const key of ['anyOf', 'oneOf'] as const) {
    const list = schema[key];
    if (Array.isArray(list)) return list.map((s) => `(${schemaToTs(s as Json)})`).join(' | ');
  }
  if (Array.isArray(schema['allOf']))
    return (schema['allOf'] as Json[]).map((s) => `(${schemaToTs(s)})`).join(' & ');
  switch (schema['type']) {
    case 'string':
      return 'string';
    case 'number':
    case 'integer':
      return 'number';
    case 'boolean':
      return 'boolean';
    case 'null':
      return 'null';
    case 'array':
      return `(${schemaToTs((schema['items'] ?? {}) as Json)})[]`;
    case 'object': {
      const props = (schema['properties'] ?? {}) as Record<string, Json>;
      const required = new Set((schema['required'] ?? []) as string[]);
      const fields = Object.entries(props).map(
        ([k, v]) => `${JSON.stringify(k)}${required.has(k) ? '' : '?'}: ${schemaToTs(v)}`,
      );
      const extra = schema['additionalProperties'];
      if (extra && typeof extra === 'object')
        fields.push(`[key: string]: ${schemaToTs(extra as Json)}`);
      else if (extra === true) fields.push('[key: string]: unknown');
      return fields.length ? `{ ${fields.join('; ')} }` : 'Record<string, never>';
    }
    default:
      return 'unknown';
  }
}

const json = (s: TSchema): Json => JSON.parse(JSON.stringify(s)) as Json;

/** Generates `packages/sdk-js/src/generated.ts` from the contract. Deterministic. */
export function generateSdk(routes: readonly RouteDef[]): string {
  const sorted = [...routes].sort((a, b) => a.id.localeCompare(b.id));
  const out: string[] = [
    '// GENERATED from @rentalos-website/api-contract. Do not edit; run `pnpm --filter @rentalos-website/api-contract generate`.',
    '',
    `export type ProblemDetails = ${schemaToTs(json(ProblemDetailsSchema))};`,
    '',
    'export interface OperationTypes {',
  ];
  for (const r of sorted) {
    const success = Object.entries(r.responses)
      .filter(([status]) => Number(status) < 300)
      .map(([, d]) => (d.schema ? schemaToTs(json(d.schema)) : 'undefined'));
    out.push(
      `  ${r.id}: {`,
      `    params: ${r.params ? schemaToTs(json(r.params)) : 'undefined'};`,
      `    query: ${r.query ? schemaToTs(json(r.query)) : 'undefined'};`,
      `    body: ${r.body ? schemaToTs(json(r.body)) : 'undefined'};`,
      `    response: ${success.join(' | ') || 'undefined'};`,
      '  };',
    );
  }
  out.push('}', '', 'export const operations = {');
  for (const r of sorted) {
    out.push(
      `  ${r.id}: { method: ${JSON.stringify(r.method)}, path: ${JSON.stringify(r.path)}, idempotent: ${Boolean(r.idempotent)} },`,
    );
  }
  out.push('} as const;', '', 'export type OperationId = keyof OperationTypes;', '');
  return out.join('\n');
}
