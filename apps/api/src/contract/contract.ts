import {
  applyDecorators,
  CallHandler,
  createParamDecorator,
  ExecutionContext,
  HttpCode,
  Inject,
  Injectable,
  type CanActivate,
  type NestInterceptor,
  RequestMapping,
  RequestMethod,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { successStatus, type RouteDef } from '@rentalos-website/api-contract';
import type { Request, Response } from 'express';
import { catchError, from, mergeMap, of, throwError, type Observable } from 'rxjs';
import { ProblemException } from '../problem.js';
import {
  IDEMPOTENCY_STORE,
  requestHash,
  type IdempotencyScope,
  type IdempotencyStore,
} from './idempotency.js';
import { compileRoute, validateRequest, type Validated } from './validation.js';

const ROUTE_KEY = 'contract:route';
export const IDEMPOTENCY_HEADER = 'idempotency-key';
const KEY_PATTERN = /^[\x21-\x7e]{1,255}$/;

type ContractRequest = Request & { contract?: Validated; idempotencyScope?: IdempotencyScope };

/**
 * Binds a handler to a contract route: HTTP method, path and success status come from the
 * contract, and the request is validated against it (see ContractGuard) before the handler runs.
 * Validators are compiled here, at startup, once per route.
 */
export function ContractRoute(route: RouteDef): MethodDecorator {
  compileRoute(route);
  return applyDecorators(
    SetMetadata(ROUTE_KEY, route),
    RequestMapping({
      path: route.path.replace(/\{(\w+)\}/g, ':$1'),
      method: RequestMethod[route.method],
    }),
    HttpCode(successStatus(route)),
  );
}

/** The validated, coerced `{ params, query, body }` of the current request. */
export const ContractInput = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): Validated => {
    const req = ctx.switchToHttp().getRequest<ContractRequest>();
    if (!req.contract) throw new Error('ContractInput used on a handler without @ContractRoute');
    return req.contract;
  },
);

@Injectable()
export class ContractGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const route = this.reflector.get<RouteDef | undefined>(ROUTE_KEY, context.getHandler());
    if (!route) return true;
    const req = context.switchToHttp().getRequest<ContractRequest>();

    let scope: IdempotencyScope | undefined;
    if (route.idempotent) {
      const key = req.header(IDEMPOTENCY_HEADER);
      if (key === undefined || key === '') {
        throw new ProblemException(
          400,
          'idempotency_key_required',
          'The Idempotency-Key header is required',
        );
      }
      if (!KEY_PATTERN.test(key)) {
        throw new ProblemException(
          400,
          'idempotency_key_invalid',
          'Idempotency-Key must be 1 to 255 printable ASCII characters',
        );
      }
      scope = { routeId: route.id, key };
    }

    const result = validateRequest(route, { params: req.params, query: req.query, body: req.body });
    if (!result.ok) {
      throw new ProblemException(
        422,
        'validation_failed',
        'The request does not match the API contract',
        {
          errors: result.errors,
        },
      );
    }
    req.contract = result.value;
    if (scope) req.idempotencyScope = scope;
    return true;
  }
}

/** Replays the stored response for a repeated Idempotency-Key; rejects a key reused with a different request. */
@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(@Inject(IDEMPOTENCY_STORE) private readonly store: IdempotencyStore) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const req = http.getRequest<ContractRequest>();
    const res = http.getResponse<Response>();
    const scope = req.idempotencyScope;
    if (!scope || !req.contract) return next.handle();

    return from(this.store.begin(scope, requestHash(req.contract))).pipe(
      mergeMap((begin) => {
        switch (begin.state) {
          case 'replay':
            res.setHeader('Idempotency-Replayed', 'true');
            res.status(begin.status);
            return of(begin.body);
          case 'mismatch':
            return throwError(
              () =>
                new ProblemException(
                  422,
                  'idempotency_key_reuse',
                  'This Idempotency-Key was used with a different request',
                ),
            );
          case 'in_progress':
            return throwError(
              () =>
                new ProblemException(
                  409,
                  'idempotency_in_progress',
                  'A request with this Idempotency-Key is still being processed',
                ),
            );
          case 'new':
            return next.handle().pipe(
              mergeMap((body) =>
                from(this.store.complete(scope, res.statusCode, body)).pipe(
                  mergeMap(() => of(body)),
                ),
              ),
              catchError((err: unknown) =>
                from(this.store.abandon(scope)).pipe(mergeMap(() => throwError(() => err))),
              ),
            );
        }
      }),
    );
  }
}
