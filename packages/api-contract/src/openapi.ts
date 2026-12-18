import type { TSchema } from 'typebox';
import { ProblemDetailsSchema } from './problem.js';
import type { RouteDef } from './route.js';

export interface OpenApiInfo {
  title: string;
  version: string;
  description?: string;
}

type Json = Record<string, unknown>;

const toJson = (schema: TSchema): Json => JSON.parse(JSON.stringify(schema)) as Json;

function parameters(where: 'path' | 'query', schema: TSchema | undefined): Json[] {
  if (!schema) return [];
  const s = toJson(schema);
  const props = (s['properties'] ?? {}) as Record<string, Json>;
  const required = new Set((s['required'] ?? []) as string[]);
  return Object.entries(props).map(([name, sch]) => ({
    name,
    in: where,
    required: where === 'path' ? true : required.has(name),
    schema: sch,
  }));
}

function operation(route: RouteDef): Json {
  const params = [
    ...parameters('path', route.params),
    ...parameters('query', route.query),
    ...(route.idempotent
      ? [
          {
            name: 'Idempotency-Key',
            in: 'header',
            required: true,
            schema: { type: 'string', minLength: 1 },
          },
        ]
      : []),
  ];
  const responses: Record<string, Json> = {};
  for (const [status, def] of Object.entries(route.responses)) {
    responses[status] = def.schema
      ? {
          description: def.description,
          content: { 'application/json': { schema: toJson(def.schema) } },
        }
      : { description: def.description };
  }
  responses['default'] = {
    description: 'Problem details (RFC 9457) with a stable `code`',
    content: {
      'application/problem+json': { schema: { $ref: '#/components/schemas/ProblemDetails' } },
    },
  };
  return {
    operationId: route.id,
    summary: route.summary,
    ...(route.tags ? { tags: [...route.tags] } : {}),
    ...(params.length ? { parameters: params } : {}),
    ...(route.body
      ? {
          requestBody: {
            required: true,
            content: { 'application/json': { schema: toJson(route.body) } },
          },
        }
      : {}),
    responses,
  };
}

/** Builds the OpenAPI 3.1 document. Output is deterministic: routes sorted by path then method. */
export function buildOpenApi(routes: readonly RouteDef[], info: OpenApiInfo): Json {
  const paths: Record<string, Record<string, Json>> = {};
  const sorted = [...routes].sort(
    (a, b) => a.path.localeCompare(b.path) || a.method.localeCompare(b.method),
  );
  for (const route of sorted) {
    (paths[route.path] ??= {})[route.method.toLowerCase()] = operation(route);
  }
  return {
    openapi: '3.1.0',
    info,
    paths,
    components: { schemas: { ProblemDetails: toJson(ProblemDetailsSchema) } },
  };
}
