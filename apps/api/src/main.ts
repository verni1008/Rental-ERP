import 'reflect-metadata';
import { loadEnv } from '@rentalos-website/env';
import { startTelemetry } from './telemetry.js';

const env = loadEnv();
await startTelemetry(env);

const { NestFactory } = await import('@nestjs/core');
const { Logger } = await import('nestjs-pino');
const { AppModule } = await import('./app.module.js');

const app = await NestFactory.create(AppModule, { bufferLogs: true });
app.useLogger(app.get(Logger));
app.enableShutdownHooks();
await app.listen(env.API_PORT);
