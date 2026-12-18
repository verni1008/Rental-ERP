import { Controller, Get, Inject, Module, Optional } from '@nestjs/common';
import { ProblemException } from './problem.js';

/** A @Global() module provides this token (array of checks) to add checks to /health/ready (for example a Redis ping in the worker). */
export const READINESS_CHECKS = Symbol('READINESS_CHECKS');
export type ReadinessCheck = () => Promise<void>;

@Controller('health')
export class HealthController {
  constructor(
    @Optional() @Inject(READINESS_CHECKS) private readonly checks: ReadinessCheck[] = [],
  ) {}

  @Get('live')
  live(): { status: 'ok' } {
    return { status: 'ok' };
  }

  @Get('ready')
  async ready(): Promise<{ status: 'ok' }> {
    try {
      await Promise.all(this.checks.map((check) => check()));
    } catch {
      throw new ProblemException(503, 'not_ready', 'A dependency is not ready');
    }
    return { status: 'ok' };
  }
}

@Module({ controllers: [HealthController] })
export class HealthModule {}
