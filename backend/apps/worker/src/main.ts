import 'reflect-metadata';
import { startTelemetry } from '@rentalos-website/api';
import { loadEnv } from '@rentalos-website/env';

const env = loadEnv();
await startTelemetry(env);

const { NestFactory } = await import('@nestjs/core');
const { Logger } = await import('nestjs-pino');
const { WorkerModule } = await import('./worker.module.js');

const app = await NestFactory.create(WorkerModule, { bufferLogs: true });
app.useLogger(app.get(Logger));
app.enableShutdownHooks();
await app.listen(env.WORKER_PORT);
