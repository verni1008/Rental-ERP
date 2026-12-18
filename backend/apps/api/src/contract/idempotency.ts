import { createHash } from 'node:crypto';

export interface IdempotencyScope {
  routeId: string;
  key: string;
}

export type BeginResult =
  | { state: 'new' }
  | { state: 'replay'; status: number; body: unknown }
  | { state: 'mismatch' }
  | { state: 'in_progress' };

/**
 * Storage for `Idempotency-Key` records (DATA_MODEL: `idempotency_keys`: key, route, request_hash,
 * response, expires 24 h). The database-backed implementation comes with the first route that needs it.
 */
export interface IdempotencyStore {
  begin(scope: IdempotencyScope, requestHash: string): Promise<BeginResult>;
  complete(scope: IdempotencyScope, status: number, body: unknown): Promise<void>;
  /** Called when the handler failed: the key can be used again. */
  abandon(scope: IdempotencyScope): Promise<void>;
}

export const IDEMPOTENCY_STORE = Symbol('IDEMPOTENCY_STORE');
export const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;

interface Entry {
  hash: string;
  expiresAt: number;
  response?: { status: number; body: unknown };
}

/** Process-local store for tests and local development. */
export class InMemoryIdempotencyStore implements IdempotencyStore {
  private readonly entries = new Map<string, Entry>();
  constructor(private readonly now: () => number = Date.now) {}

  private id(s: IdempotencyScope): string {
    return `${s.routeId}\u0000${s.key}`;
  }

  async begin(scope: IdempotencyScope, requestHash: string): Promise<BeginResult> {
    const id = this.id(scope);
    const found = this.entries.get(id);
    if (found && found.expiresAt > this.now()) {
      if (found.hash !== requestHash) return { state: 'mismatch' };
      return found.response ? { state: 'replay', ...found.response } : { state: 'in_progress' };
    }
    this.entries.set(id, { hash: requestHash, expiresAt: this.now() + IDEMPOTENCY_TTL_MS });
    return { state: 'new' };
  }

  async complete(scope: IdempotencyScope, status: number, body: unknown): Promise<void> {
    const entry = this.entries.get(this.id(scope));
    if (entry) entry.response = { status, body };
  }

  async abandon(scope: IdempotencyScope): Promise<void> {
    this.entries.delete(this.id(scope));
  }
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (typeof value === 'object' && value !== null) {
    const o = value as Record<string, unknown>;
    return `{${Object.keys(o)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

/** Hash of the validated request, independent of key order. Never logged. */
export function requestHash(input: { params: unknown; query: unknown; body: unknown }): string {
  return createHash('sha256').update(canonical(input)).digest('hex');
}
