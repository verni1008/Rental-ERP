import { Type } from 'typebox';
import { defineRoute } from './route.js';

const Ok = Type.Object({ status: Type.Literal('ok') }, { additionalProperties: false });

export const healthLive = defineRoute({
  id: 'healthLive',
  method: 'GET',
  path: '/health/live',
  summary: 'Liveness probe',
  tags: ['health'],
  responses: { 200: { description: 'The process is running', schema: Ok } },
});

export const healthReady = defineRoute({
  id: 'healthReady',
  method: 'GET',
  path: '/health/ready',
  summary: 'Readiness probe',
  tags: ['health'],
  responses: { 200: { description: 'Dependencies are reachable', schema: Ok } },
});

/** Every route of the website API. Add new routes here first, then run `pnpm --filter @rentalos-website/api-contract generate`. */
export const routes = [healthLive, healthReady] as const;
