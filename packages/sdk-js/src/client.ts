import {
  operations,
  type OperationId,
  type OperationTypes,
  type ProblemDetails,
} from './generated.js';

/** Thrown for any non-2xx response; carries the RFC 9457 problem. */
export class ApiError extends Error {
  readonly problem: ProblemDetails;
  constructor(problem: ProblemDetails) {
    super(`${problem.code}: ${problem.title}`);
    this.name = 'ApiError';
    this.problem = problem;
  }
}

type Part<K extends string, V> = [V] extends [undefined] ? { [P in K]?: never } : { [P in K]: V };

type Idem<K extends OperationId> = (typeof operations)[K] extends { idempotent: true }
  ? { idempotencyKey: string }
  : { idempotencyKey?: never };

export type CallInput<K extends OperationId> = Part<'params', OperationTypes[K]['params']> &
  Part<'query', OperationTypes[K]['query']> &
  Part<'body', OperationTypes[K]['body']> &
  Idem<K>;

export interface ClientOptions {
  /** For example `/api` (the site's same-origin proxy) or `http://localhost:3200`. */
  baseUrl: string;
  fetch?: typeof fetch;
}

export interface ApiClient {
  call<K extends OperationId>(
    id: K,
    ...input: [CallInput<K>] extends [Record<string, never | undefined>]
      ? [] | [CallInput<K>]
      : [CallInput<K>]
  ): Promise<OperationTypes[K]['response']>;
}

export function createClient(options: ClientOptions): ApiClient {
  const doFetch = options.fetch ?? fetch;
  return {
    async call(id, ...rest) {
      const op = operations[id];
      const input = (rest[0] ?? {}) as {
        params?: Record<string, string>;
        query?: Record<string, unknown>;
        body?: unknown;
        idempotencyKey?: string;
      };
      let path: string = op.path;
      for (const [k, v] of Object.entries(input.params ?? {}))
        path = path.replace(`{${k}}`, encodeURIComponent(v));
      const qs = new URLSearchParams();
      for (const [k, v] of Object.entries(input.query ?? {}))
        if (v !== undefined) qs.set(k, String(v));
      const url = `${options.baseUrl.replace(/\/$/, '')}${path}${qs.size ? `?${qs}` : ''}`;
      const headers: Record<string, string> = { accept: 'application/json' };
      if (input.body !== undefined) headers['content-type'] = 'application/json';
      if (input.idempotencyKey) headers['idempotency-key'] = input.idempotencyKey;
      const res = await doFetch(url, {
        method: op.method,
        headers,
        ...(input.body === undefined ? {} : { body: JSON.stringify(input.body) }),
      });
      const text = await res.text();
      const data: unknown = text ? JSON.parse(text) : undefined;
      if (!res.ok) throw new ApiError(data as ProblemDetails);
      return data as never;
    },
  };
}
