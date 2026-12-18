import { describe, expect, it } from 'vitest';
import { runSample, SAMPLE_JOB_OPTIONS } from './sample.js';
import { SampleProcessor } from './sample.processor.js';
import type { Job } from 'bullmq';

describe('sample queue', () => {
  it('is configured for 3 attempts with exponential backoff', () => {
    expect(SAMPLE_JOB_OPTIONS.attempts).toBe(3);
    expect(SAMPLE_JOB_OPTIONS.backoff).toEqual({ type: 'exponential', delay: 1000 });
  });

  it('fails until enough attempts were made, then succeeds', () => {
    expect(() => runSample({ failTimes: 2 }, 0)).toThrow();
    expect(() => runSample({ failTimes: 2 }, 1)).toThrow();
    expect(runSample({ failTimes: 2 }, 2)).toEqual({ attempts: 3 });
    expect(runSample({ failTimes: 0 }, 0)).toEqual({ attempts: 1 });
  });

  it('processor retries like BullMQ would: succeeds on the third attempt', async () => {
    const processor = new SampleProcessor();
    const attempts = SAMPLE_JOB_OPTIONS.attempts ?? 1;
    let result: unknown;
    for (let made = 0; made < attempts; made++) {
      try {
        result = await processor.process({ data: { failTimes: 2 }, attemptsMade: made } as Job<{
          failTimes: number;
        }>);
        break;
      } catch {
        // BullMQ would schedule the next attempt after the backoff delay.
      }
    }
    expect(result).toEqual({ attempts: 3 });
  });
});
