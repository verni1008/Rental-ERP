import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { ConfigModule } from './config.js';
import { HealthModule } from './health.js';
import { LoggingModule } from './logging.js';
import { ProblemDetailsFilter } from './problem.js';

@Module({
  imports: [ConfigModule, LoggingModule, HealthModule],
  providers: [{ provide: APP_FILTER, useClass: ProblemDetailsFilter }],
})
export class AppModule {}
