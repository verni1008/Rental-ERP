import { RedisContainer, type StartedRedisContainer } from '@testcontainers/redis';

export interface TestRedis {
  container: StartedRedisContainer;
  host: string;
  port: number;
  url: string;
  stop(): Promise<void>;
}

/** Redis 7.4, as in docker-compose.yml. Needs a running Docker daemon. */
export async function startRedis(): Promise<TestRedis> {
  const container = await new RedisContainer('redis:7.4-alpine').start();
  const host = container.getHost();
  const port = container.getPort();
  return {
    container,
    host,
    port,
    url: `redis://${host}:${port}`,
    stop: async () => {
      await container.stop();
    },
  };
}
