# Project Memory

Current state of the project. Update after every task.

## Current status

Backend foundation done on 18 December 2026 (TASK-001 to 010 except frontend-dependent ones, plus 018 and 019), merged on branch task-001-init-monorepo, not pushed. Frontend (TASK-011 onwards) paused by request: backend first. Nothing has been run against real Docker Postgres or Redis (Docker not running).

## Completed

- TASK-001 monorepo; TASK-002 Docker Compose and packages/env; TASK-003 API skeleton; TASK-004 worker skeleton; TASK-005 api-contract and sdk-js; TASK-006 validation and Idempotency-Key; TASK-007 packages/db with append-only audit_log; TASK-010 packages/domain; TASK-008 CI (workflows never run on GitHub); TASK-009 Terraform skeleton (validated only, never planned or applied); TASK-018 audit service and outbox; TASK-019 email module (only signup.code template; 13 others need copy).
- TASK-011 partly: packages/i18n committed on branch task-011-i18n-ui-tokens (not merged); packages/ui not started.

## Next

- Backend phase 0/1 items done. Next backend: TASK-020 staff console needs frontend; TASK-044 onwards (leads, forms) are Phase 3.
- Then frontend: finish TASK-011, TASK-012 onwards.

## State of RentalOS (the product this website sells), 17 December 2026

Keep this section current from what Samarth shares; it drives `content/data/feature-status.ts`.

- RentalOS Phase 0 and Phase 1 (R0 foundation) complete, except its TASK-009 (Azure, deferred): monorepo, API, worker, contract and SDK, database with row-level security, staff authentication with authenticator app, roles and scopes, approvals, audit log, outbox, webhooks, partner credentials and idempotency, settings and tax engine, files, notifications, documents, i18n (en, fr, ar) and design tokens, web shell, data table, organisation and user screens, feature catalogue by plan, platform console and support access.
- RentalOS Phase 2 (R1) in progress: customers (TASK-029), corporate accounts (030), duplicates and blacklist (031), customer 360 (032), car groups and vehicles (033) done. Next: vehicle costs and transfers, rates and pricing, reservations, agreements, staff app, money, booking engine connector, first AI.
- Nothing is in production or with a pilot customer yet, so no feature is `available` or `pilot`.
- RentalOS endpoints the website needs that do not exist yet: `GET /v1/public/plans`, `POST /v1/platform/signups` (+ status and handoff), platform webhooks. Prompt ready in the brief's `for-rentalos/` folder.
- RentalOS pins: Node 24, pnpm 12.26, Turborepo 2.11, TypeScript 6.0, Next.js 16.5, React 19.3, NestJS 12.6, TypeBox 1.4, Ajv 8.20, Drizzle 0.45, BullMQ 6.7, Tailwind 4.3, Vitest 5.1, Playwright 1.65.

## Decisions from Samarth

- Keep the same tech stack as RentalOS (17 December 2026).
- The website is a separate product built by a separate developer (17 December 2026).

## Open questions

See README.md "Open questions for Samarth" (name and domain, prices and add-on units, trial terms, third-party choices, data region, legal texts, comparison pages).

## Known issues

- Open questions from the developers (docs silent): secrets required in staging and production; DATABASE_MIGRATION_URL required or not; Umami local setup; currency exponent table; PRICING_PUBLISHED public or not; which role runs audit_log retention; audit_log record_id type; idempotency store backed by database (which task); 422 for validation; Arabic digits; UI string fallback; focus-ring colour value; RentalOS token source file.
