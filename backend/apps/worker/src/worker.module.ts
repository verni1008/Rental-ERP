import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import {
  ConfigModule,
  ContractModule,
  HealthModule,
  LoggingModule,
  ProblemDetailsFilter,
} from '@rentalos-website/api';
import { QueueModule } from './queue.module.js';

/** The worker serves only /health/live and /health/ready on WORKER_PORT. */
@Module({
  imports: [ConfigModule, LoggingModule, ContractModule, QueueModule, HealthModule],
  providers: [{ provide: APP_FILTER, useClass: ProblemDetailsFilter }],
})
export class WorkerModule {}
