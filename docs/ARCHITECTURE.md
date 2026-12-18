# RentalOS Website: Architecture

## Summary

- **Same shape as RentalOS, smaller.** A pnpm + Turborepo monorepo with a Next.js site (`apps/site`), a NestJS modular monolith API (`apps/api`) and a BullMQ worker (`apps/worker`), PostgreSQL 16 and Redis, hosted on Azure (ADR-003, ADR-004).
- **Static first.** Public pages are statically generated at build time from MDX content and data files, served from Azure Front Door's cache. The API is only needed for forms, search, the assistant, signup and the console. If the API is down, every page still reads (PRD non-functional).
- **One organisation, not multi-tenant.** The website's data belongs to RentalOS (the company). No row-level security per tenant; access control is by staff role in the console. Prospect personal data is minimised and retained per `DATA_MODEL.md`.
- **RentalOS through its APIs only** (ADR-001). The website calls RentalOS's public endpoints (plan catalogue, OpenAPI file, help links) and platform endpoints (signup) with an OAuth 2.0 client, and receives RentalOS platform webhooks. It never reads RentalOS's database and never shares code with it beyond copied conventions.
- **Contract-first API** with TypeBox + Ajv (ADR-005), OpenAPI 3.1 generated, typed client (`packages/sdk-js`) used by the site.
- **Outbox and idempotent consumers** for every state change that must reach the CRM, email or RentalOS (ADR-008).

## System context

```mermaid
flowchart LR
  subgraph Visitors
    v[Prospects and customers]
    staff[RentalOS staff]
  end
  subgraph Website
    fd[Azure Front Door CDN + WAF]
    site[apps/site Next.js]
    api[apps/api NestJS]
    worker[apps/worker BullMQ]
    db[(PostgreSQL 16)]
    redis[(Redis)]
    blob[(Blob: media, OG images, manifests)]
    umami[Umami analytics]
  end
  subgraph RentalOS
    ros_api[RentalOS API: public, platform, channel]
    ros_app[RentalOS web app]
  end
  subgraph External
    crm[HubSpot CRM]
    cal[Cal.com scheduler]
    acs[Azure Communication Services Email]
    ts[Cloudflare Turnstile]
    llm[Claude on Microsoft Foundry]
    entra[Microsoft Entra ID]
  end
  v-->fd-->site
  staff-->fd
  site-->api
  site-->umami
  site-->ts
  api-->db
  api-->redis
  worker-->db
  worker-->redis
  worker-->crm
  worker-->acs
  worker-->ros_api
  api-->ros_api
  ros_api-->api
  api-->llm
  api-->cal
  cal-->api
  site-->entra
  v-->ros_app
```

## Apps

| App | Responsibility | Rendering |
| --- | --- | --- |
| `apps/site` | Public pages, forms, calculators, help, developers, signup flow, console UI | Next.js App Router; static generation for content routes (`generateStaticParams` per locale), on-demand revalidation for data-driven pages (plan catalogue, integrations) via a signed revalidate route; client components only for interactive parts (forms, calculator, assistant, search, console) |
| `apps/api` | Forms, leads, demo bookings, signups, newsletter, search, assistant, migration check, console API, webhooks in (RentalOS, scheduler) | NestJS 12 modular monolith, Express 5 |
| `apps/worker` | Outbox publisher, CRM sync, email sending, RentalOS provisioning retries, content indexing, retention clean-up, lifecycle emails | Same codebase as `apps/api`, separate entry point (as RentalOS ADR-031) |

The site calls the API through a same-origin proxy route (`/api/v1/*` → `API_INTERNAL_URL`), as RentalOS ADR-049 does, so forms need no CORS and cookies stay first-party.

## API modules

Each module lives in `apps/api/src/modules/<name>/` with the RentalOS layout (`api/`, `application/`, `domain/`, `infra/`, `events.ts`, `index.ts`). Modules talk only through `index.ts` and events.

| Module | Covers | Publishes (examples) |
| --- | --- | --- |
| `leads` | Lead records from every form, deduplicated by email; consent; activity | `lead.created`, `lead.updated` |
| `forms` | Demo, early access, contact, contact sales, partner forms; Turnstile check; rate limits | `form.submitted` |
| `demos` | Demo bookings from the scheduler (webhook in), reschedules, cancellations | `demo.booked`, `demo.cancelled` |
| `signups` | Trial signup state machine, email codes, RentalOS provisioning, handoff, lifecycle from RentalOS webhooks | `signup.started`, `signup.verified`, `signup.provisioned`, `signup.failed`, `signup.activated` |
| `newsletter` | Double opt-in, topics, unsubscribe | `subscription.confirmed`, `subscription.cancelled` |
| `catalogue` | Cached RentalOS plan catalogue (and snapshot fallback); serves the site at build and revalidation | `catalogue.changed` |
| `search` | Help and developer docs search over `content_chunks` | — |
| `ai` | `AiGateway`, assistant, migration check, lead summary | `ai.answer_logged` |
| `content-index` | Consumes the deploy manifest; chunks and upserts | `content.indexed` |
| `crm` | `CrmConnector` (HubSpot, fake): contacts, deals, notes, timeline events | `crm.sync_failed` |
| `email` | Templates (en, fr, ar), sending through ACS (Mailpit locally), suppression list | — |
| `staff` | Console users (Entra ID), roles, audit | `staff.signed_in` |
| `audit`, `outbox`, `files` | Shared | — |

## Key flows

### Trial signup to RentalOS workspace (W2)

```mermaid
sequenceDiagram
  participant V as Visitor (apps/site)
  participant A as apps/api signups
  participant W as apps/worker
  participant R as RentalOS platform API
  participant E as Email (ACS)
  V->>A: POST /v1/signups (email, turnstile token, locale)
  A->>A: verify Turnstile, rate limit, create signup (started), code hash
  A->>E: send 6-digit code (via outbox)
  V->>A: POST /v1/signups/{id}/verify (code)
  A-->>V: verified (signup token, httpOnly cookie, 60 min)
  V->>A: POST /v1/signups/{id}/company (company, country, fleet, lines, plan intent, sample data, terms)
  A->>A: state provisioning + outbox event
  W->>R: POST /v1/platform/signups (Idempotency-Key = signup id, OAuth client credentials)
  R-->>W: 201 { tenantId, region, handoffUrl, handoffExpiresAt }
  W->>A: state provisioned, store tenantId, sealed handoff URL
  V->>A: GET /v1/signups/{id}/status (poll every 2 s)
  A-->>V: provisioned + handoff URL (once; then cleared)
  V->>R: Browser goes to handoffUrl: set password and authenticator, then onboarding
  R-->>A: webhook platform.tenant.activated (HMAC signed)
  A->>A: state activated; CRM deal stage; lifecycle emails scheduled
```

- Failures: RentalOS `409 signup_exists` → state `duplicate`, the visitor is offered `/signup/resume`; `5xx` or timeout → worker retries with backoff for 30 minutes (same idempotency key), the page says "taking longer than usual, we will email you"; after 30 minutes → `failed`, staff alerted, console retry.
- The handoff URL is stored encrypted (`FIELD_ENCRYPTION_KEY`) and deleted on first read or expiry. `/signup/resume` requires a fresh email code and asks RentalOS for a new link (`POST /v1/platform/signups/{id}/handoff`).

### Form to lead to CRM

1. Site posts the form with the Turnstile token and `Idempotency-Key` (generated per form render).
2. API validates (Ajv), verifies Turnstile, applies rate limits, upserts the lead by normalised email, writes the submission and an outbox event in one transaction.
3. Worker: sends the confirmation email; syncs contact, deal and note to HubSpot (idempotent by `external_refs`); for demo forms, the scheduler embed then books the slot and its webhook links the booking to the lead.
4. W-AI-03 writes the lead summary after the sync (if AI is on) and adds it as a CRM note.

### Plan catalogue

- At build and every 15 minutes, the `catalogue` module fetches `GET {RENTALOS_API_URL}/v1/public/plans` (ETag), validates it with the TypeBox schema, stores it, and on change calls the site's revalidate route for `/pricing`, plan badges and the comparison table.
- If RentalOS is unreachable at build, the committed snapshot `content/data/plans.snapshot.json` is used and the build logs a warning. CI fails if the snapshot is older than 30 days and RentalOS is reachable with a different hash.

### Content build and index

1. `packages/content` loads MDX and data, validates frontmatter (TypeBox), runs the claims checks, compiles MDX, and emits typed modules for the site and `content-manifest.json`.
2. The deploy uploads the manifest to Blob and calls the API's signed `POST /v1/internal/content/deployed`.
3. The worker job `content.index` updates `content_chunks` for changed hashes and deletes chunks for removed URLs.

## Folder structure

```
rentalos-website/
  apps/
    site/                # Next.js: public pages, signup flow, help, developers, console
    api/                 # NestJS modular monolith
    worker/              # BullMQ workers (entry point over the api codebase)
  packages/
    api-contract/        # TypeBox schemas -> openapi.yaml (the website's own API)
    sdk-js/              # generated client for the website API
    rentalos-client/     # typed client for the RentalOS endpoints we use, generated from RentalOS's OpenAPI (public, platform)
    domain/              # pure functions: pricing calculator, ROI, currency display, signup state machine, slugging
    db/                  # Drizzle schema, migrations, seed
    content/             # MDX loader, frontmatter schemas, claims checks, manifest, translation tooling
    ui/                  # RentalOS tokens (copied) + marketing components
    i18n/                # en, fr, ar (hi later) UI message catalogues (ICU)
    env/                 # typed environment (TypeBox + Ajv)
    config/              # tsconfig, eslint, prettier
    testing/             # Testcontainers helpers, RentalOS fake, HubSpot fake, scheduler fake
  content/
    en/ fr/ ar/          # pages, modules, ai, solutions, regions, integrations, blog, guides, help, developers, glossary, changelog, legal, trust
    data/                # feature-status.ts, plans.snapshot.json, integrations.ts, references.ts, sub-processors.ts, certifications.ts, jobs.ts, terms.ts, import-fields.ts, authors.ts, navigation.ts
    media/               # images (originals; optimised at build)
  evals/                 # W-AI-01, W-AI-02, W-AI-03, W-AI-04
  infra/                 # Terraform for Azure; docker for local
  scripts/               # screenshots (Playwright against RentalOS staging), link check
  docs/                  # this brief after TASK-001 (CLAUDE.md stays at the root)
```

## Performance targets

- Static pages: TTFB under 200 ms from the CDN edge; LCP ≤ 2.0 s on a mid-range phone over 4G.
- API p95 under 300 ms for forms and search; assistant first token under 3 s.
- Build under 10 minutes for all locales (incremental static regeneration for data-driven pages).

## Reliability

- Zero-downtime deploys (Container Apps revisions); backward-compatible migrations (expand, migrate, contract).
- Forms: if the API is down, the site shows "We could not send this, please try again or email us at …" and keeps the form filled; no silent loss.
- Daily database backups with point-in-time restore (7 days is enough for this data; leads are also in the CRM).
