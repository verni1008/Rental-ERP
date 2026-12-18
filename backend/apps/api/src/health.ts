import { Controller, Inject, Module, Optional } from '@nestjs/common';
import { healthLive, healthReady } from '@rentalos-website/api-contract';
import { ContractRoute } from './contract/index.js';
import { ProblemException } from './problem.js';

/** A @Global() module provides this token (array of checks) to add checks to /health/ready (for example a Redis ping in the worker). */
export const READINESS_CHECKS = Symbol('READINESS_CHECKS');
export type ReadinessCheck = () => Promise<void>;

const READY_TIMEOUT_MS = 2000;

/** A hung dependency must fail readiness quickly instead of hanging the probe. */
function withTimeout(work: Promise<void>, ms: number): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('readiness check timed out')), ms);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

@Controller()
export class HealthController {
  constructor(
    @Optional() @Inject(READINESS_CHECKS) private readonly checks: ReadinessCheck[] = [],
  ) {}

  @ContractRoute(healthLive)
  live(): { status: 'ok' } {
    return { status: 'ok' };
  }

  @ContractRoute(healthReady)
  async ready(): Promise<{ status: 'ok' }> {
    try {
      await Promise.all(this.checks.map((check) => withTimeout(check(), READY_TIMEOUT_MS)));
    } catch {
      throw new ProblemException(503, 'not_ready', 'A dependency is not ready');
    }
    return { status: 'ok' };
  }
}

@Module({ controllers: [HealthController] })
export class HealthModule {}
