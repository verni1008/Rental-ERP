import { startRedis, type TestRedis } from '@rentalos-website/testing';
import { Queue, QueueEvents, Worker } from 'bullmq';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runSample, SAMPLE_JOB_OPTIONS, SAMPLE_QUEUE, type SampleJobData } from './sample.js';

// Real Redis 7.4. Needs Docker; run with `pnpm --filter @rentalos-website/worker test:integration`.
let redis: TestRedis;
let queue: Queue<SampleJobData>;
let worker: Worker<SampleJobData>;
let events: QueueEvents;

beforeAll(async () => {
  redis = await startRedis();
  const connection = { host: redis.host, port: redis.port };
  queue = new Queue<SampleJobData>(SAMPLE_QUEUE, { connection, prefix: 'test' });
  events = new QueueEvents(SAMPLE_QUEUE, { connection, prefix: 'test' });
  worker = new Worker<SampleJobData>(
    SAMPLE_QUEUE,
    async (job) => runSample(job.data, job.attemptsMade),
    {
      connection,
      prefix: 'test',
    },
  );
  await events.waitUntilReady();
}, 120_000);

afterAll(async () => {
  await worker?.close();
  await events?.close();
  await queue?.close();
  await redis?.stop();
});

describe('sample queue on Redis', () => {
  const fast = { ...SAMPLE_JOB_OPTIONS, backoff: { type: 'exponential', delay: 20 } };

  it('retries a failing job and completes on the third attempt', async () => {
    const job = await queue.add('sample', { failTimes: 2 }, fast);
    const result = await job.waitUntilFinished(events, 15_000);
    expect(result).toEqual({ attempts: 3 });
  });

  it('marks a job failed once its attempts are used up', async () => {
    const job = await queue.add('sample', { failTimes: 99 }, fast);
    await expect(job.waitUntilFinished(events, 15_000)).rejects.toThrow(/failed on purpose/);
    expect((await queue.getJob(job.id ?? ''))?.attemptsMade).toBe(3);
  });
});
