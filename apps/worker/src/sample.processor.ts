import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { runSample, SAMPLE_QUEUE, type SampleJobData } from './sample.js';

@Processor(SAMPLE_QUEUE)
export class SampleProcessor extends WorkerHost {
  async process(job: Job<SampleJobData>): Promise<{ attempts: number }> {
    return runSample(job.data, job.attemptsMade);
  }
}
