# Project Memory

Current state of the project. Update after every task.

## Current status

Not started. The brief was written on 17 December 2026. Next task: TASK-001.

## Completed

- (none)

## Next

- TASK-001 Initialise the monorepo and move the brief into `docs/`.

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

- (none)
