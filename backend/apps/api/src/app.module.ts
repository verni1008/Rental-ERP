import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { ContractModule } from './contract/index.js';
import { ConfigModule } from './config.js';
import { HealthModule } from './health.js';
import { LoggingModule } from './logging.js';
import { ProblemDetailsFilter } from './problem.js';

@Module({
  imports: [ConfigModule, LoggingModule, ContractModule, HealthModule],
  providers: [{ provide: APP_FILTER, useClass: ProblemDetailsFilter }],
})
export class AppModule {}
