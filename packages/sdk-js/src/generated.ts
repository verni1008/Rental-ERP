// GENERATED from @rentalos-website/api-contract. Do not edit; run `pnpm --filter @rentalos-website/api-contract generate`.

export type ProblemDetails = { "type": string; "title": string; "status": number; "detail"?: string; "instance"?: string; "code": string; "errors"?: ({ "in": ("params") | ("query") | ("body"); "path": string; "code": string; "message": string })[]; [key: string]: unknown };

export interface OperationTypes {
  healthLive: {
    params: undefined;
    query: undefined;
    body: undefined;
    response: { "status": "ok" };
  };
  healthReady: {
    params: undefined;
    query: undefined;
    body: undefined;
    response: { "status": "ok" };
  };
}

export const operations = {
  healthLive: { method: "GET", path: "/health/live", idempotent: false },
  healthReady: { method: "GET", path: "/health/ready", idempotent: false },
} as const;

export type OperationId = keyof OperationTypes;
