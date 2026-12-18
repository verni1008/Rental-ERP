import { Ajv } from 'ajv';
import addFormatsModule from 'ajv-formats';
import type { FormatsPlugin } from 'ajv-formats';
import type { ErrorObject, ValidateFunction } from 'ajv';
import { EnvSchema, publicEnvSchema, type Env, type PublicEnv } from './schema.js';

export { EnvSchema, publicEnvSchema, type Env, type PublicEnv } from './schema.js';

export type EnvSource = Readonly<Record<string, string | undefined>>;

/** Thrown for any invalid environment. The message names variables, never values. */
export class EnvError extends Error {
  readonly variables: readonly string[];
  constructor(variables: readonly string[], details: readonly string[]) {
    super(`Invalid environment:\n${details.map((d) => `  - ${d}`).join('\n')}`);
    this.name = 'EnvError';
    this.variables = variables;
  }
}

// Compiled once at module load.
const ajv = new Ajv({ allErrors: true, coerceTypes: true, useDefaults: true, strict: false });
// ajv-formats is CommonJS; under NodeNext the callable is on .default.
const addFormats = (addFormatsModule as unknown as { default: FormatsPlugin }).default;
addFormats(ajv);
const validateEnv: ValidateFunction = ajv.compile(EnvSchema);
const validatePublic: ValidateFunction = ajv.compile(publicEnvSchema);

const LIST_VARS: readonly string[] = ['SITE_LOCALES', 'AI_FEATURES_DISABLED'];
const JSON_VARS: readonly string[] = ['ENTRA_GROUP_ROLES'];

/** Optional locally, required when APP_ENV is staging or production (secrets come from Key Vault). */
const REQUIRED_WHEN_DEPLOYED = [
  'REVALIDATE_SECRET',
  'RENTALOS_WEBHOOK_SECRET',
  'HELP_INDEX_SIGNING_KEY',
  'FIELD_ENCRYPTION_KEY',
  'FIELD_HASH_KEY',
  'SIGNUP_TOKEN_SECRET',
  'TURNSTILE_SECRET_KEY',
  'ENTRA_TENANT_ID',
  'ENTRA_CLIENT_ID',
  'ENTRA_CLIENT_SECRET',
  'STAFF_JWT_SECRET',
] as const;

function describe(e: ErrorObject): { name: string; text: string } {
  const missing = e.keyword === 'required' ? String(e.params['missingProperty']) : undefined;
  const name = missing ?? (e.instancePath.split('/')[1] || '(environment)');
  // Never read e.data: values must not appear in messages.
  return { name, text: `${name}: ${missing ? 'is required' : (e.message ?? 'is invalid')}` };
}

function fail(errors: readonly ErrorObject[]): never {
  const items = errors.map(describe);
  throw new EnvError(
    [...new Set(items.map((i) => i.name))],
    items.map((i) => i.text),
  );
}

/** Empty strings mean "unset"; list and JSON variables are decoded before validation. */
function normalise(source: EnvSource, keys: ReadonlySet<string> | null): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const bad: string[] = [];
  for (const [k, raw] of Object.entries(source)) {
    if (raw === undefined || raw.trim() === '') continue;
    if (keys && !keys.has(k)) continue;
    if (LIST_VARS.includes(k)) {
      out[k] = raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (JSON_VARS.includes(k)) {
      try {
        out[k] = JSON.parse(raw);
      } catch {
        bad.push(k);
      }
    } else {
      out[k] = raw;
    }
  }
  if (bad.length)
    throw new EnvError(
      bad,
      bad.map((k) => `${k}: must be valid JSON`),
    );
  return out;
}

/** Validate a source (default `process.env`). Throws EnvError naming variables, never values. */
export function parseEnv(source: EnvSource = process.env): Env {
  const data = normalise(source, null);
  if (!validateEnv(data)) fail(validateEnv.errors ?? []);
  const env = data as unknown as Env;
  if (env.APP_ENV === 'staging' || env.APP_ENV === 'production') {
    const rec = env as unknown as Record<string, unknown>;
    const missing = REQUIRED_WHEN_DEPLOYED.filter((k) => rec[k] === undefined);
    if (missing.length) {
      throw new EnvError(
        missing,
        missing.map((k) => `${k}: is required when APP_ENV is ${env.APP_ENV}`),
      );
    }
  }
  return env;
}

let cached: Env | undefined;
/** Memoised parseEnv(process.env). */
export function loadEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}

const PUBLIC_KEYS: ReadonlySet<string> = new Set(Object.keys(publicEnvSchema.properties));

/** Validate only the browser-safe variables. */
export function parsePublicEnv(source: EnvSource = process.env): PublicEnv {
  const data = normalise(source, PUBLIC_KEYS);
  if (!validatePublic(data)) fail(validatePublic.errors ?? []);
  return data as unknown as PublicEnv;
}
