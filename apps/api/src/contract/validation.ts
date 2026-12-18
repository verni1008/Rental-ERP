import { Ajv, type ErrorObject, type ValidateFunction } from 'ajv';
import addFormatsModule from 'ajv-formats';
import type { FormatsPlugin } from 'ajv-formats';
import type { RouteDef } from '@rentalos-website/api-contract';

export type Where = 'params' | 'query' | 'body';

export interface FieldError {
  in: Where;
  path: string;
  code: string;
  message: string;
}

export interface Validated {
  params: Record<string, unknown>;
  query: Record<string, unknown>;
  body: unknown;
}

type Json = Record<string, unknown>;

/** Every object schema rejects unknown fields unless it says otherwise (RULES.md: unknown fields rejected). */
export function strictify(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(strictify);
  if (typeof schema !== 'object' || schema === null) return schema;
  const out: Json = {};
  for (const [k, v] of Object.entries(schema as Json)) {
    out[k] =
      k === 'properties' && typeof v === 'object' && v !== null
        ? Object.fromEntries(Object.entries(v as Json).map(([pk, pv]) => [pk, strictify(pv)]))
        : strictify(v);
  }
  if (
    out['type'] === 'object' &&
    !('additionalProperties' in out) &&
    !('patternProperties' in out)
  ) {
    out['additionalProperties'] = false;
  }
  return out;
}

// ajv-formats is CommonJS; under NodeNext the callable is on .default.
const addFormats = (addFormatsModule as unknown as { default: FormatsPlugin }).default;

// Bodies are never coerced. Path and query values arrive as strings, so they are.
const bodyAjv = new Ajv({ allErrors: true, coerceTypes: false, useDefaults: true, strict: false });
const stringAjv = new Ajv({ allErrors: true, coerceTypes: true, useDefaults: true, strict: false });
addFormats(bodyAjv);
addFormats(stringAjv);

interface Compiled {
  params: ValidateFunction | undefined;
  query: ValidateFunction | undefined;
  body: ValidateFunction | undefined;
}

const compiled = new WeakMap<RouteDef, Compiled>();

/** Compiles a route's validators once; later calls return the same functions. Call at startup. */
export function compileRoute(route: RouteDef): Compiled {
  let c = compiled.get(route);
  if (!c) {
    c = {
      params: route.params ? stringAjv.compile(strictify(route.params) as object) : undefined,
      query: route.query ? stringAjv.compile(strictify(route.query) as object) : undefined,
      body: route.body ? bodyAjv.compile(strictify(route.body) as object) : undefined,
    };
    compiled.set(route, c);
  }
  return c;
}

/** Maps Ajv errors to field errors. Names locations and rules only, never submitted values. */
function toFieldErrors(where: Where, errors: readonly ErrorObject[]): FieldError[] {
  return errors.map((e) => {
    const extra =
      e.keyword === 'additionalProperties'
        ? `/${String(e.params['additionalProperty'])}`
        : e.keyword === 'required'
          ? `/${String(e.params['missingProperty'])}`
          : '';
    return {
      in: where,
      path: `${e.instancePath}${extra}` || '/',
      code: e.keyword,
      message: e.message ?? 'is invalid',
    };
  });
}

export type ValidationResult = { ok: true; value: Validated } | { ok: false; errors: FieldError[] };

export function validateRequest(
  route: RouteDef,
  input: { params: unknown; query: unknown; body: unknown },
): ValidationResult {
  const c = compileRoute(route);
  const errors: FieldError[] = [];
  const value: Validated = { params: {}, query: {}, body: undefined };

  const run = (where: Where, fn: ValidateFunction | undefined, data: unknown) => {
    if (!fn) return data;
    // Ajv coerces and applies defaults in place, so work on a copy.
    const copy = data === undefined ? undefined : structuredClone(data);
    if (!fn(copy)) errors.push(...toFieldErrors(where, fn.errors ?? []));
    return copy;
  };

  value.params = (run('params', c.params, { ...(input.params as Json) }) ?? {}) as Json;
  value.query = (run('query', c.query, { ...(input.query as Json) }) ?? {}) as Json;
  if (c.body) {
    if (input.body === undefined) {
      errors.push({ in: 'body', path: '/', code: 'required', message: 'a JSON body is required' });
    } else {
      value.body = run('body', c.body, input.body);
    }
  }
  return errors.length ? { ok: false, errors } : { ok: true, value };
}
