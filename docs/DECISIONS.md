# Architecture Decision Records

Status is **Accepted** unless marked **Proposed** (waiting for Samarth). Change a decision only with a new ADR that supersedes it. ADRs of the RentalOS repository are cited as "RentalOS ADR-0xx".

## ADR-001 Separate repository; RentalOS only through its APIs
**Decision:** The website lives in its own repository and talks to RentalOS only through RentalOS's public and platform HTTP APIs and webhooks. No shared database, no imported code.
**Reason:** Different users, release cycle and risks; built by another developer in parallel. Same rule as RentalOS ADR-002 for the booking engine.

## ADR-002 Scope of the website (Proposed)
**Decision:** The website covers marketing, pricing, demo and early access, trial signup, help centre, developer portal, trust centre and a staff console. It does not take car bookings for operators' customers (the booking engine) and does not bill RentalOS subscriptions (RentalOS `platform-billing`, RentalOS ADR-029 and TASK-184).
**Reason:** Each job stays with the product that owns the data.

## ADR-003 Same stack and versions as RentalOS
**Decision:** Node 24, TypeScript 6 strict, pnpm 12 + Turborepo 2, Next.js 16.5 + React 19.3, NestJS 12.6, TypeBox 1.4 + Ajv 8, Drizzle 0.45, PostgreSQL 16, Redis 7.4 + BullMQ 6.7, Tailwind 4.3, Vitest 5, Playwright 1.65, Azure. Follow RentalOS upgrades.
**Reason:** One team can work on both; shared conventions; Samarth's instruction to keep the stack the same.

## ADR-004 Next.js site, NestJS API and worker in one monorepo
**Decision:** `apps/site` (Next.js), `apps/api` (NestJS modular monolith), `apps/worker` (BullMQ entry point over the API codebase), with a same-origin proxy from the site to the API.
**Reason:** Same shape as RentalOS (ADR-003, ADR-031, ADR-049 there); forms, signup orchestration, CRM sync and the assistant need a real backend with queues.

## ADR-005 Contract-first API with TypeBox and Ajv
**Decision:** TypeBox schemas in `packages/api-contract` generate OpenAPI 3.1 and the site's client; Ajv validates every request (unknown fields rejected) and every RentalOS response. No Zod.
**Reason:** RentalOS ADR-005 and ADR-032.

## ADR-006 Content in Git as MDX with typed frontmatter
**Decision:** All page, module, blog, help, developer, legal and trust content is MDX per locale in `content/`, with TypeBox frontmatter schemas, compiled at build in `packages/content`. No CMS at the start.
**Reason:** One developer, reviewable changes, preview deployments, typed data, no extra service. Revisit (for example Payload on PostgreSQL) if non-developers edit weekly.

## ADR-007 Design tokens copied from RentalOS with a drift test
**Decision:** RentalOS token values are copied into `packages/ui/src/tokens`, with a snapshot test of the shared tokens; marketing tokens are added alongside. When RentalOS changes a token, update the snapshot in a dedicated pull request.
**Reason:** Visual consistency without a code dependency (ADR-001). Later, a published `@rentalos/tokens` package may replace the copy.

## ADR-008 Transactional outbox and idempotent consumers
**Decision:** Every state change that must reach email, the CRM or RentalOS writes an outbox event in the same transaction; consumers record processed event ids.
**Reason:** No lost leads or signups when a provider is down. RentalOS ADR-010 and ADR-040.

## ADR-009 Money as integer minor units; calculators as pure functions
**Decision:** All prices and calculator results are integer minor units plus currency; pricing, yearly, add-ons, currency display and ROI are pure functions in `packages/domain` with the worked examples as tests.
**Reason:** RentalOS ADR-012 and ADR-025; the pricing page must never show a wrong number.

## ADR-010 Honest launch mode and feature status from data
**Decision:** `SITE_MODE` (`early_access` | `trial`) drives calls to action. Every feature mention renders status and plan from `content/data/feature-status.ts` and the plan catalogue. `pnpm content:check` blocks prices, unsupported claims, customer references without permission and certifications without evidence.
**Reason:** RentalOS is still in R1; the website must not promise what the product does not do yet.

## ADR-011 Trial creates a real RentalOS workspace through a platform API (Proposed)
**Decision:** The website verifies the email with a one-time code and collects company details, then the worker calls RentalOS `POST /v1/platform/signups` (OAuth client credentials, `Idempotency-Key` = signup id). RentalOS returns a single-use handoff URL where the owner sets a password and authenticator. The website stores no passwords. Trial terms to confirm: 14 days, Growth features, no card, optional sample data, one trial per company email domain unless staff allow.
**Reason:** The prospect tries the real product; RentalOS keeps ownership of tenants, users and security (its ADR-036, ADR-051, ADR-052).

## ADR-012 Plan catalogue owned by RentalOS
**Decision:** Plans, prices, minimums, yearly rule, add-ons, trial length, indicative exchange rates and features per plan come from RentalOS `GET /v1/public/plans`, generated from its `FEATURES` catalogue and plan prices. The website caches it, keeps a committed snapshot as fallback, and shows numbers only when `PRICING_PUBLISHED=true`.
**Reason:** One source of truth for what a plan includes and costs (RentalOS ADR-052).

## ADR-013 Not multi-tenant
**Decision:** The website's database belongs to one organisation; no tenant id and no row-level security. Console access by staff role; personal data protected by minimisation, retention and encryption where stated.
**Reason:** Simpler and correct for this data; RLS would add cost without a benefit.

## ADR-014 HubSpot as the first CRM, behind `CrmConnector` (Proposed)
**Decision:** HubSpot free CRM through a private app token; the website database stays the source of truth for consent.
**Reason:** Free, widely used, good API; swappable.

## ADR-015 Cal.com for demo scheduling, behind `SchedulerConnector` (Proposed)
**Decision:** Cal.com embed on `/demo` step 3 and its webhooks; loaded only when the visitor chooses to pick a time.
**Reason:** Open source, self-hostable, multi-host and multi-language; no scheduler to build.

## ADR-016 Cookieless analytics with Umami; no ad trackers (Proposed)
**Decision:** Self-hosted Umami; no Google Analytics, Meta, LinkedIn or other trackers without a new ADR and a consent manager.
**Reason:** Privacy promise of the product, no cookie banner needed, fast pages.

## ADR-017 Cloudflare Turnstile and Front Door WAF for bot protection (Proposed)
**Decision:** Turnstile on every public form and signup step 1, verified server-side; WAF managed rules and rate limiting in front of the API.
**Reason:** Spam and signup abuse are the main risks of a public site; Turnstile has no image puzzles and good privacy.

## ADR-018 Microsoft Entra ID for staff sign-in (Proposed)
**Decision:** Console sign-in through Entra ID OIDC with group-to-role mapping; the API issues its own short-lived session.
**Reason:** Azure is already the platform; MFA and joiner/leaver handled centrally.

## ADR-019 Developer portal on the website with Scalar
**Decision:** The public API documentation (RentalOS TASK-183) lives at `/developers`, rendering RentalOS's OpenAPI with Scalar API Reference and hand-written guides.
**Reason:** One public place for docs, same design and search; RentalOS keeps only the OpenAPI file as the source.

## ADR-020 Help centre on the website with a signed index for RentalOS
**Decision:** Help articles live at `/help` with stable slugs and `appPath` frontmatter; the site publishes `/help/index.json` signed with Ed25519 for RentalOS AI-15 (its TASK-141) to ingest.
**Reason:** One set of help content for visitors, users and the in-app assistant.

## ADR-021 Assistant retrieval with PostgreSQL full-text first
**Decision:** The site assistant retrieves from `content_chunks` with PostgreSQL full-text search per locale and trigram matching; no embeddings unless the evaluation set fails, then `pgvector` with an ADR naming the embedding model.
**Reason:** Small corpus, no extra provider, matches RentalOS's "PostgreSQL first" search rule.

## ADR-022 `AiGateway` with Claude on Microsoft Foundry
**Decision:** All LLM calls go through `AiGateway` with `claude-opus-5-5` on Foundry and first-party API fallback, prompts versioned in code, structured outputs, daily budget.
**Reason:** RentalOS ADR-021.

## ADR-023 Locales with English slugs and no automatic redirect
**Decision:** en at the root, `/fr`, `/ar` (and `/hi` later); slugs in English; no `Accept-Language` redirect, a suggestion banner instead; `hreflang` only for reviewed translations.
**Reason:** Stable links, crawlable pages, honest translations.

## ADR-024 Static generation behind a CDN; the API is optional for reading
**Decision:** Public pages are statically generated (with on-demand revalidation for data-driven pages) and served from Front Door; only forms, search, assistant, signup and console need the API.
**Reason:** Speed, cost and availability: the site stays readable when the API or RentalOS is down.

## ADR-025 Code lives in `backend/` and `frontend/` (supersedes the folder layout in ADR-004)
**Decision:** All code sits under two top-level folders. `backend/` holds `apps/api`, `apps/worker` and the packages `config`, `env`, `domain`, `db`, `api-contract`, `sdk-js` and `testing`. `frontend/` holds `apps/site` and the packages `ui` and `i18n`. The frontend may import shared packages from `backend/packages` (for example `domain`, `sdk-js`, `config`); the backend never imports from `frontend/`. `docs/`, `infra/`, `docker-compose.yml` and the root tooling files stay at the root. The pnpm workspace globs are `backend/apps/*`, `backend/packages/*`, `frontend/apps/*` and `frontend/packages/*`. Package names (`@rentalos-website/*`) do not change.
**Reason:** Samarth's instruction (18 December 2026) for a simple two-folder split. ADR-004 still stands for the shape (site, api and worker in one monorepo); only the paths changed.
