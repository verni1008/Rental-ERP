import { fileURLToPath } from 'node:url';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';

export interface TestPostgres {
  container: StartedPostgreSqlContainer;
  /** `website_migrator`, the role that runs migrations. */
  migrationUrl: string;
  /** `website_app`, the runtime role. */
  appUrl: string;
  stop(): Promise<void>;
}

const INIT_SQL = fileURLToPath(
  new URL('../../../../infra/docker/postgres-init.sql', import.meta.url),
);

/**
 * The same image and the same init SQL as docker-compose.yml: roles, extensions, `umami` database.
 * Needs a running Docker daemon.
 */
export async function startPostgres(): Promise<TestPostgres> {
  const container = await new PostgreSqlContainer('pgvector/pgvector:0.8.7-pg16')
    .withDatabase('website')
    .withUsername('postgres')
    .withPassword('postgres')
    .withCopyFilesToContainer([
      { source: INIT_SQL, target: '/docker-entrypoint-initdb.d/01-init.sql' },
    ])
    .start();
  const hostPort = `${container.getHost()}:${container.getPort()}`;
  return {
    container,
    migrationUrl: `postgres://website_migrator:website_migrator@${hostPort}/website`,
    appUrl: `postgres://website_app:website_app@${hostPort}/website`,
    stop: async () => {
      await container.stop();
    },
  };
}
