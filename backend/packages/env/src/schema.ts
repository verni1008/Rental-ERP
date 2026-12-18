import { Type, type Static } from 'typebox';

const lits = (values: readonly string[], def?: string) =>
  Type.Union(
    values.map((v) => Type.Literal(v)),
    def === undefined ? {} : { default: def },
  );
const secret = () => Type.Optional(Type.String({ minLength: 1 }));
const optString = () => Type.Optional(Type.String({ minLength: 1 }));
const port = (def: number) => Type.Integer({ minimum: 1, maximum: 65535, default: def });
const url = () => Type.String({ format: 'uri', minLength: 1 });

export const LOCALES = ['en', 'fr', 'ar'] as const;

/** Variables safe for the browser (SITE_* and NEXT_PUBLIC_*, plus PRICING_PUBLISHED). */
export const publicEnvProperties = {
  SITE_NAME: Type.String({ minLength: 1, default: 'RentalOS' }),
  SITE_URL: url(),
  SITE_MODE: lits(['early_access', 'trial'], 'early_access'),
  PRICING_PUBLISHED: Type.Boolean({ default: false }),
  SITE_LOCALES: Type.Array(lits(LOCALES), { minItems: 1, uniqueItems: true, default: ['en'] }),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: optString(),
  NEXT_PUBLIC_UMAMI_URL: Type.Optional(url()),
  NEXT_PUBLIC_UMAMI_WEBSITE_ID: optString(),
  NEXT_PUBLIC_CALCOM_ORIGIN: Type.Optional(url()),
  NEXT_PUBLIC_CALCOM_EVENT_PATH: optString(),
  NEXT_PUBLIC_SENTRY_DSN: optString(),
};

export const publicEnvSchema = Type.Object(publicEnvProperties);
export type PublicEnv = Static<typeof publicEnvSchema>;

/** Full server-side environment. Mirrors `.env.example`. */
export const EnvSchema = Type.Object({
  NODE_ENV: lits(['development', 'test', 'production'], 'development'),
  APP_ENV: lits(['local', 'preview', 'staging', 'production'], 'local'),
  LOG_LEVEL: lits(['fatal', 'error', 'warn', 'info', 'debug', 'trace'], 'info'),
  SITE_PORT: port(3100),
  API_PORT: port(3200),
  WORKER_PORT: port(3202),
  API_INTERNAL_URL: url(),

  ...publicEnvProperties,
  REVALIDATE_SECRET: secret(),

  RENTALOS_MODE: lits(['fake', 'live'], 'fake'),
  RENTALOS_API_URL: url(),
  RENTALOS_APP_URL: url(),
  RENTALOS_OPENAPI_URL: url(),
  RENTALOS_CLIENT_ID: optString(),
  RENTALOS_CLIENT_SECRET: secret(),
  RENTALOS_WEBHOOK_SECRET: secret(),
  HELP_INDEX_SIGNING_KEY: secret(),

  DATABASE_URL: Type.String({ minLength: 1, pattern: '^postgres(ql)?://' }),
  DATABASE_MIGRATION_URL: Type.Optional(
    Type.String({ minLength: 1, pattern: '^postgres(ql)?://' }),
  ),
  DATABASE_POOL_MAX: Type.Integer({ minimum: 1, maximum: 200, default: 10 }),

  REDIS_URL: Type.String({ minLength: 1, pattern: '^rediss?://' }),
  QUEUE_PREFIX: Type.String({ minLength: 1, default: 'website' }),

  AZURE_STORAGE_CONNECTION_STRING: Type.String({ minLength: 1 }),
  BLOB_CONTAINER: Type.String({ minLength: 1, default: 'website-media' }),

  FIELD_ENCRYPTION_KEY: secret(),
  FIELD_HASH_KEY: secret(),
  SIGNUP_TOKEN_SECRET: secret(),

  EMAIL_PROVIDER: lits(['smtp', 'acs'], 'smtp'),
  SMTP_HOST: Type.String({ minLength: 1, default: 'localhost' }),
  SMTP_PORT: port(1026),
  EMAIL_FROM: Type.String({ minLength: 1 }),
  ACS_CONNECTION_STRING: secret(),

  TURNSTILE_SECRET_KEY: secret(),

  CRM_PROVIDER: lits(['fake', 'hubspot'], 'fake'),
  HUBSPOT_PRIVATE_APP_TOKEN: secret(),

  SCHEDULER_PROVIDER: lits(['fake', 'calcom'], 'fake'),
  CALCOM_WEBHOOK_SECRET: secret(),

  ENTRA_TENANT_ID: optString(),
  ENTRA_CLIENT_ID: optString(),
  ENTRA_CLIENT_SECRET: secret(),
  /** Map of Entra group object id to role. */
  ENTRA_GROUP_ROLES: Type.Record(Type.String(), Type.String(), { default: {} }),
  STAFF_JWT_SECRET: secret(),

  AI_PROVIDER: lits(['none', 'foundry', 'anthropic'], 'none'),
  AI_MODEL: Type.String({ minLength: 1, default: 'claude-opus-5-5' }),
  ANTHROPIC_FOUNDRY_RESOURCE: optString(),
  ANTHROPIC_FOUNDRY_API_KEY: secret(),
  ANTHROPIC_API_KEY: secret(),
  AI_DAILY_BUDGET_USD: Type.Number({ minimum: 0, default: 20 }),
  AI_FEATURES_DISABLED: Type.Array(Type.String({ minLength: 1 }), { default: [] }),

  APPLICATIONINSIGHTS_CONNECTION_STRING: secret(),
});

export type Env = Static<typeof EnvSchema>;
