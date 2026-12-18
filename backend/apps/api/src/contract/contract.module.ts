import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ContractGuard, IdempotencyInterceptor } from './contract.js';
import { IDEMPOTENCY_STORE, InMemoryIdempotencyStore } from './idempotency.js';

/** Registers contract validation and Idempotency-Key handling for every route bound with @ContractRoute. */
@Module({
  providers: [
    // In-memory until the database-backed store exists (open question in the task report).
    { provide: IDEMPOTENCY_STORE, useFactory: () => new InMemoryIdempotencyStore() },
    { provide: APP_GUARD, useClass: ContractGuard },
    { provide: APP_INTERCEPTOR, useClass: IdempotencyInterceptor },
  ],
  exports: [IDEMPOTENCY_STORE],
})
export class ContractModule {}
