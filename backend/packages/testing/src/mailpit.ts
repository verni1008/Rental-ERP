import { GenericContainer, Wait, type StartedTestContainer } from 'testcontainers';

export interface TestMailpit {
  container: StartedTestContainer;
  smtpHost: string;
  smtpPort: number;
  apiUrl: string;
  stop(): Promise<void>;
}

/** Mailpit, as in docker-compose.yml. SMTP on `smtpPort`, HTTP API on `apiUrl`. Needs Docker. */
export async function startMailpit(): Promise<TestMailpit> {
  const container = await new GenericContainer('axllent/mailpit:v1.35.1')
    .withExposedPorts(1025, 8025)
    .withWaitStrategy(Wait.forListeningPorts())
    .start();
  return {
    container,
    smtpHost: container.getHost(),
    smtpPort: container.getMappedPort(1025),
    apiUrl: `http://${container.getHost()}:${container.getMappedPort(8025)}`,
    stop: async () => {
      await container.stop();
    },
  };
}
