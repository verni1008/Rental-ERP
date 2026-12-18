import type { JobsOptions } from 'bullmq';

export const SAMPLE_QUEUE = 'sample';

/** Retries with exponential backoff (1 s, 2 s) before a job is marked failed. */
export const SAMPLE_JOB_OPTIONS: JobsOptions = {
  attempts: 3,
  backoff: { type: 'exponential', delay: 1000 },
  removeOnComplete: 100,
  removeOnFail: 500,
};

export interface SampleJobData {
  /** Number of attempts that should fail before the job succeeds (demonstrates retries). */
  failTimes: number;
}

/** Pure job logic: throws while the attempts made so far are fewer than `failTimes`. */
export function runSample(data: SampleJobData, attemptsMade: number): { attempts: number } {
  if (attemptsMade < data.failTimes) throw new Error('sample job failed on purpose');
  return { attempts: attemptsMade + 1 };
}
