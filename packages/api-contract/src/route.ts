import type { Static, TSchema } from 'typebox';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ResponseDef {
  description: string;
  /** Omit for an empty body. */
  schema?: TSchema;
}

/**
 * One route of the website API. The contract is the source of truth (RULES.md, API):
 * OpenAPI, the JS SDK and (TASK-006) request validation are all derived from it.
 */
export interface RouteDef {
  /** Stable operation id, lowerCamelCase. */
  id: string;
  method: HttpMethod;
  /** OpenAPI path template, e.g. `/v1/signups/{id}/verify`. */
  path: string;
  summary: string;
  tags?: readonly string[];
  /** Object schema; one property per `{name}` in the path. */
  params?: TSchema;
  query?: TSchema;
  body?: TSchema;
  /** True when the `Idempotency-Key` header is required (public form POSTs, signup steps). */
  idempotent?: boolean;
  /** Success responses by status code. Errors are always RFC 9457 problem details. */
  responses: Readonly<Record<number, ResponseDef>>;
}

export function defineRoute<const R extends RouteDef>(route: R): R {
  return route;
}

export type BodyOf<R extends RouteDef> = R['body'] extends TSchema ? Static<R['body']> : undefined;

/** The lowest 2xx status declared for the route (the one the handler answers with). */
export function successStatus(route: RouteDef): number {
  const codes = Object.keys(route.responses)
    .map(Number)
    .filter((n) => n >= 200 && n < 300)
    .sort((a, b) => a - b);
  return codes[0] ?? 200;
}
