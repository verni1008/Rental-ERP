# RentalOS Website: Tech Stack

Same foundations as RentalOS so that one team can work on both (ADR-003). Versions below are the ones RentalOS pins on 17 December 2026 (from its `package.json` files and `MEMORY.md`); use the same versions at TASK-001, then follow RentalOS when it upgrades. Note that RentalOS moved past its own `tech-stack.md` (Next.js 16.5, not 15; NestJS 12.6, not 11): this file uses what RentalOS actually runs.

## 1. At a glance

| Layer | Choice (version) | Why |
| --- | --- | --- |
| Language | TypeScript 6.0 strict everywhere | Same as RentalOS; no Python needed (no forecasting or optimisation here) |
| Runtime | Node.js 24 LTS (`>=24.7.0`, `.nvmrc` 24) | Same as RentalOS |
| Monorepo | pnpm 12.26 workspaces + Turborepo 2.11 | Same |
| Website | Next.js 16.5 (App Router), React 19.3, Tailwind CSS 4.3 with the RentalOS design tokens, Radix UI primitives (dialog 1.3, dropdown-menu 2.2, popover 1.3, plus accordion, tabs, navigation-menu), lucide-react, Fontsource Inter and Noto Sans Arabic | Same as RentalOS `apps/web`; static generation for public pages |
| Content | MDX 3 (`@mdx-js/mdx`) compiled in `packages/content`; frontmatter validated with TypeBox + Ajv; `remark-gfm`, `rehype-slug`, `rehype-autolink-headings`; Shiki for code blocks | Content in Git, typed, reviewed in pull requests (ADR-006) |
| Forms | React Hook Form 7.93 with the Ajv resolver against the same TypeBox schemas as the API (RentalOS ADR-050 pattern, precompiled validators) | Same |
| Data fetching in client components | TanStack Query 5 | Same |
| Console tables | TanStack Table 9 + TanStack Virtual 3 (copy RentalOS's data table pattern; do not import RentalOS code) | Same |
| API | NestJS 12.6 modular monolith, Express 5, nestjs-pino, OpenTelemetry | Same |
| Contract and validation | TypeBox 1.4 + Ajv 8.20 (+ ajv-formats 3); no Zod, class-validator, Joi or Yup | Same (RentalOS ADR-005) |
| Database | PostgreSQL 16 (Azure Flexible Server) with `pg_trgm`; `pgvector` installed but unused until ADR-021 says otherwise | Same image locally: `pgvector/pgvector:0.8.7-pg16` |
| ORM | Drizzle 0.45 with committed SQL migrations, own migration runner (as RentalOS ADR-033) | Same |
| Jobs and cache | Redis 7.4 + BullMQ 6.7 (`@nestjs/bullmq` 12) | Same |
| AI | Claude `claude-opus-5-5` through Microsoft Foundry (`@anthropic-ai/foundry-sdk`), first-party Anthropic API fallback (`@anthropic-ai/sdk`), behind `AiGateway` | Same as RentalOS ADR-021 |
| Search | PostgreSQL full-text + trigram | Same principle ("PostgreSQL first") |
| API reference rendering | Scalar API Reference (`@scalar/api-reference-react`) fed with RentalOS's OpenAPI | Open source, themeable with tokens, works with OpenAPI 3.1 (ADR-019) |
| Files and media | Azure Blob Storage, Front Door CDN; `sharp` 0.35 for image optimisation at build; `next/og` for Open Graph images | Same |
| Email | Azure Communication Services Email (`@azure/communication-email` 1.1); nodemailer 10 to Mailpit locally | Same |
| Spreadsheet header parsing (browser) | `papaparse` (CSV), `read-excel-file` (XLSX) | Small, no server upload |
| Bot protection | Cloudflare Turnstile | Free, privacy-friendly (ADR-017) |
| Analytics | Umami (self-hosted) | Cookieless (ADR-016) |
| CRM | HubSpot (free CRM) through its REST API | ADR-014 |
| Scheduling | Cal.com embed and webhooks | ADR-015 |
| Staff auth | Microsoft Entra ID (OIDC) with `jose` 6 for tokens | ADR-018 |
| Testing | Vitest 5.1, Testcontainers (PostgreSQL, Redis), Playwright 1.65 with `@axe-core/playwright`, Lighthouse CI, `lychee` link checker | Same plus web-quality tools |
| Observability | OpenTelemetry → Azure Application Insights (`@azure/monitor-opentelemetry`); Sentry for front-end errors | Same |
| CI/CD | GitHub Actions; Turborepo remote cache; gitleaks; CodeQL; Dependabot; preview deployments per pull request (Container Apps revision with label) | Same |
| Infrastructure | Terraform; Azure Container Apps (site, api, worker, umami), PostgreSQL Flexible Server, Managed Redis, Blob, Front Door with WAF, Key Vault, Application Insights, Container Registry, Communication Services | Same as RentalOS (separate resource group) |

## 2. Repository layout

See `ARCHITECTURE.md` (folder structure).

## 3. Environments

| Environment | Purpose | Estimated Azure cost |
| --- | --- | --- |
| Local | Docker Compose: PostgreSQL 16, Redis, Azurite, Mailpit, Umami; RentalOS fake | — |
| Preview | One per pull request, against the RentalOS fake, `noindex` | Included in staging |
| Staging | Every merge to `main`, against RentalOS staging, `noindex` and basic auth | About US$60–100 a month (estimate: small Container Apps, Burstable PostgreSQL B1ms, smallest Managed Redis) |
| Production | Public | About US$150–250 a month plus AI usage (estimate; Front Door Standard is a large part) |

RentalOS's own Azure set-up (its TASK-009) is deferred; the website can run locally and on preview environments until Samarth provides Azure details. The website should use a separate resource group in the same subscription.

## 4. Conventions (same as RentalOS)

- Money in integer minor units; calculation functions in `packages/domain` (copy RentalOS's `money` approach: half-up rounding, allocation; ADR-009).
- Dates with the `Temporal` polyfill (`@js-temporal/polyfill` 0.5) in domain code; `timestamptz` in the database.
- IDs: UUID v7 (`uuid` 14).
- Errors: RFC 9457 problem details with stable `code`.
- i18n: ICU messages (`intl-messageformat` 12) in `packages/i18n`; no hard-coded text in components; content text lives in MDX per locale.
- Logical CSS properties only (right-to-left), as RentalOS `@rentalos/ui/eslint` enforces; copy that ESLint rule.

## 5. Later, not at the start

- A headless CMS (for example Payload on PostgreSQL) if non-developers edit content weekly (ADR-006).
- `pgvector` embeddings for the assistant if full-text retrieval fails its evaluation (ADR-021).
- A shared `@rentalos/tokens` package published from the RentalOS repository instead of copied tokens (ADR-007).
