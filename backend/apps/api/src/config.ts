import { Global, Module } from '@nestjs/common';
import { loadEnv, type Env } from '@rentalos-website/env';

/** Injection token for the validated environment. */
export const ENV = Symbol('ENV');

@Global()
@Module({
  providers: [{ provide: ENV, useFactory: (): Env => loadEnv() }],
  exports: [ENV],
})
export class ConfigModule {}
