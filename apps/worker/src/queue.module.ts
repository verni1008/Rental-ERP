import { getQueueToken, BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import type { Queue } from 'bullmq';
import { ENV, READINESS_CHECKS, type ReadinessCheck } from '@rentalos-website/api';
import type { Env } from '@rentalos-website/env';
import { SAMPLE_JOB_OPTIONS, SAMPLE_QUEUE } from './sample.js';
import { SampleProcessor } from './sample.processor.js';

/** BullMQ connection (REDIS_URL, QUEUE_PREFIX), the sample queue with retries, and the Redis readiness check. */
@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [ENV],
      useFactory: (env: Env) => ({ connection: { url: env.REDIS_URL }, prefix: env.QUEUE_PREFIX }),
    }),
    BullModule.registerQueue({ name: SAMPLE_QUEUE, defaultJobOptions: SAMPLE_JOB_OPTIONS }),
  ],
  providers: [
    SampleProcessor,
    {
      provide: READINESS_CHECKS,
      inject: [getQueueToken(SAMPLE_QUEUE)],
      useFactory: (queue: Queue): ReadinessCheck[] => [
        async () => {
          // A round trip to Redis; throws if the connection is down.
          await queue.getJobCounts('waiting');
        },
      ],
    },
  ],
  exports: [READINESS_CHECKS],
})
export class QueueModule {}
