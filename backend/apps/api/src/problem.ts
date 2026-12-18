import {
  Catch,
  HttpException,
  HttpStatus,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Request, Response } from 'express';

/** RFC 9457 problem details with a stable machine-readable `code`. */
export interface ProblemDetails {
  [extension: string]: unknown;
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  code: string;
}

const CODES: Readonly<Record<number, string>> = {
  400: 'bad_request',
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not_found',
  405: 'method_not_allowed',
  409: 'conflict',
  413: 'payload_too_large',
  415: 'unsupported_media_type',
  422: 'validation_failed',
  429: 'rate_limited',
  503: 'service_unavailable',
};

/** Throw this (or any HttpException with a `code` in its body) to choose the stable code. */
export class ProblemException extends HttpException {
  /** `extensions` become extra members of the problem body (RFC 9457 §3.2), for example `errors`. */
  constructor(status: number, code: string, detail?: string, extensions?: Record<string, unknown>) {
    super({ code, detail, extensions }, status);
  }
}

export function toProblem(exception: unknown, instance?: string): ProblemDetails {
  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    const body = exception.getResponse();
    const obj = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
    const code = typeof obj['code'] === 'string' ? obj['code'] : (CODES[status] ?? 'http_error');
    const detail =
      status >= 500
        ? undefined
        : typeof obj['detail'] === 'string'
          ? obj['detail']
          : typeof obj['message'] === 'string'
            ? obj['message']
            : typeof body === 'string'
              ? body
              : undefined;
    const extensions =
      typeof obj['extensions'] === 'object' && obj['extensions'] !== null
        ? (obj['extensions'] as Record<string, unknown>)
        : {};
    return {
      ...extensions,
      type: 'about:blank',
      title: HttpStatus[status]?.toLowerCase().replaceAll('_', ' ') ?? 'error',
      status,
      ...(detail === undefined ? {} : { detail }),
      ...(instance === undefined ? {} : { instance }),
      code,
    };
  }
  return {
    type: 'about:blank',
    title: 'internal server error',
    status: 500,
    ...(instance === undefined ? {} : { instance }),
    code: 'internal_error',
  };
}

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const req = http.getRequest<Request & { log?: { error: (o: object, m: string) => void } }>();
    const res = http.getResponse<Response>();
    const problem = toProblem(exception, req.originalUrl?.split('?')[0]);
    if (problem.status >= 500) req.log?.error({ err: exception }, 'unhandled error');
    res.status(problem.status).type('application/problem+json').json(problem);
  }
}
