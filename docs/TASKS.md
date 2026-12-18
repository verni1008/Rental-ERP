# Tasks

Work one task at a time: **implement → test → review → tick here → update MEMORY.md → next task.** Each task fits in one pull request. References in brackets point to `PRD.md` criteria (W1-03), pages (`PAGES.md` §), AI features (W-AI-01) and worked examples (WE-W01). Work in the order listed unless `MEMORY.md` says otherwise. Page tasks write English first; French and Arabic come in Phase 3 (and with each later page task once the translation tooling exists).

## Phase 0: Setup

- [x] TASK-001 Initialise the monorepo: pnpm workspaces, Turborepo, `packages/config` (TypeScript strict, ESLint flat config banning Zod/class-validator/Joi/Yup, Prettier), root scripts, `.nvmrc`; move the brief files into `docs/` and keep `CLAUDE.md` at the root with paths updated (ADR-003, ADR-004)
- [x] TASK-002 Docker Compose: PostgreSQL 16 (`pgvector/pgvector:0.8.7-pg16`, `pg_trgm`), Redis, Azurite, Mailpit, Umami; `.env.example` and `packages/env` (TypeBox + Ajv typed config)
- [x] TASK-003 NestJS API skeleton (`apps/api`): health, config, structured logging with request id, RFC 9457 errors, OpenTelemetry
- [x] TASK-004 Worker skeleton (`apps/worker`) sharing the API codebase; BullMQ connection; a sample queue with retries
- [x] TASK-005 `packages/api-contract` with TypeBox, OpenAPI 3.1 generation, `packages/sdk-js` generation and a CI check that both are current (ADR-005)
- [x] TASK-006 Ajv validation bound to contract routes (compiled once, unknown fields rejected), problem-details mapping, `Idempotency-Key` support
- [x] TASK-007 `packages/db` with Drizzle, own migration runner, separate migration and app users, `audit_log` append-only grants
- [ ] TASK-008 GitHub Actions CI: install, lint, typecheck, unit and integration tests (Testcontainers), build for changed packages; gitleaks; CodeQL; Dependabot (W0-01)
- [ ] TASK-009 Terraform for Azure staging and production (Container Apps for site, api, worker, umami; PostgreSQL Flexible Server; Managed Redis; Blob; Front Door with WAF; Key Vault; Application Insights; Container Registry; Communication Services); preview deployment per pull request (W0-01). May be deferred until Samarth gives Azure details, like RentalOS TASK-009
- [x] TASK-010 `packages/domain` with money (minor units, currency, half-up rounding, scaled-rate conversion) and time helpers (Temporal) with tests

## Phase 1: Foundation (W0)

- [ ] TASK-011 `packages/i18n` (en, fr, ar; ICU; `localeDirection`, `negotiateLocale`, formatters) and `packages/ui` tokens copied from RentalOS with drift snapshot test, marketing tokens, Tailwind 4 theme generation, light/dark, logical-properties ESLint rule (W0-02, ADR-007)
- [ ] TASK-012 `packages/content`: MDX loader and compiler, frontmatter TypeBox schemas per content type, locale fallback with note, typed output for the site, `content-manifest.json` (W0-03, ADR-006)
- [ ] TASK-013 `pnpm content:check`: claims rules from `CONTENT.md` §2, alt text, internal links (`lychee` for external, weekly), draft translation guard (W1-11)
- [ ] TASK-014 `apps/site` shell: locale routing (`/`, `/fr`, `/ar`), layout, header with mega menu, footer, language and theme switchers, locale suggestion banner, 404/500/maintenance, nonce CSP and security headers, same-origin `/api/v1/*` proxy (W0-04, ADR-023, ADR-024)
- [ ] TASK-015 `content/data/feature-status.ts` with the initial values from `CONTENT.md` §3; `packages/rentalos-client` generated from RentalOS's OpenAPI; RentalOS fake in `packages/testing`; `catalogue` module with snapshot fallback; `Feature`, `StatusBadge`, `PlanBadge` components (W0-06, ADR-010, ADR-012)
- [ ] TASK-016 SEO base: metadata helper, canonical and `hreflang`, sitemap index and per-locale sitemaps, `robots.txt` per environment, `security.txt`, `llms.txt`, JSON-LD helpers, `next/og` image generator with right-to-left (W0-04, `SEO.md`)
- [ ] TASK-017 Analytics: Umami script (deferred), event helper, `cta_click` and `lang_switch` events, cookie policy facts data (ADR-016)
- [ ] TASK-018 Outbox and idempotent consumers; audit log service (ADR-008)
- [ ] TASK-019 Email module: code-defined templates with safe merge fields (en, fr, ar), SMTP (Mailpit) and ACS senders, `email_messages`, suppression list, `List-Unsubscribe` headers
- [ ] TASK-020 Staff console: Entra ID OIDC sign-in, API session with rotating refresh token, roles, console shell (RentalOS back-office layout), audit view (W0-05, ADR-018)
- [ ] TASK-021 Playwright base with axe and en/ar screenshots; Lighthouse CI with budgets from `SEO.md` on the pages that exist (W1-12)
- [ ] TASK-022 `scripts/screenshots`: Playwright capture from RentalOS staging demo tenant (en, fr, ar; light, dark; 1440 and 1024); media pipeline (`sharp`, AVIF/WebP, `srcset`); `ScreenshotFrame` and labelled illustration fallback (`CONTENT.md` §9)

## Phase 2: Marketing pages (W1, English)

- [ ] TASK-023 Marketing components set: `Hero`, `ProofStrip`, `ProblemAnswer`, `AreaTiles`, `CtaBand`, `Faq` (with FAQPage JSON-LD), `ScreenshotCarousel`, `StepFlow`, `StateDiagram`, `Callout`; mode CTAs by `SITE_MODE` (W1-01, W2-07)
- [ ] TASK-024 Home page (`PAGES.md` §1, `CONTENT.md` §5) (W1-01)
- [ ] TASK-025 `/product` overview and `/product/apps` (W1-01)
- [ ] TASK-026 `AreaTemplate`; area pages rental, leasing, chauffeur (W1-01)
- [ ] TASK-027 Area pages fleet care, money, planning and pricing, connected fleet (W1-01)
- [ ] TASK-028 Module data (24 modules: id, slug, area, feature key, statuses diagram), `ModuleTemplate`, `ModuleCard`, `ModuleGrid`, `/product/modules` index with filters (W1-01)
- [ ] TASK-029 Module pages M01–M08 (`CONTENT.md` §6) (W1-01)
- [ ] TASK-030 Module pages M09–M16 (W1-01)
- [ ] TASK-031 Module pages M17–M24 (W1-01)
- [ ] TASK-032 `/product/ai` overview with principles, AI feature data, `AiFeatureTemplate`, 16 AI pages (`CONTENT.md` §7) (W1-01)
- [ ] TASK-033 `/product/fair-damage` and `/product/migration` (W1-01)
- [ ] TASK-034 `/product/roadmap` from feature status (W1-01)
- [ ] TASK-035 Six solution pages (`PAGES.md` §2, `CONTENT.md` §8) (W1-02)
- [ ] TASK-036 Region pages Middle East, Africa and islands, India; Europe and United States behind a data flag (W1-02)
- [ ] TASK-037 Pricing page: plan cards, billing toggle, what's included, add-ons, comparison table from the catalogue, what is never charged, FAQ, `PRICING_PUBLISHED` switch with "Talk to us about pricing" fallback, SoftwareApplication offers (W1-03)
- [ ] TASK-038 Pricing calculator: domain functions reproducing WE-W01 to WE-W09, `PriceCalculator` and `CurrencySelect` components with breakdown (W1-03, ADR-009)
- [ ] TASK-039 Integrations data (`PAGES.md` §4 list with category, region, status, `logoAllowed`), directory with filters and search, `IntegrationTemplate` pages (W1-04)
- [ ] TASK-040 Company pages: about, contact (page only), contact sales (page only), careers, press kit, partners (page only) (W1-05)
- [ ] TASK-041 Trust centre: overview, security, privacy, AI principles, sub-processors (data and change log), data residency, compliance (W1-05)
- [ ] TASK-042 `LegalTemplate` with versions and effective dates; placeholders clearly marked "awaiting lawyer" that block the production build until replaced (W1-05)
- [ ] TASK-043 Blog: listing, post, categories, authors, RSS, OG images, `Article` JSON-LD; two launch posts from Samarth's outline (W1-09)

## Phase 3: Conversion, translations and launch (W1)

- [ ] TASK-044 `leads` and `forms` modules: Turnstile verification, honeypot and minimum fill time, rate limits, idempotency, consents append-only, lead deduplication (W1-07, ADR-017)
- [ ] TASK-045 Early access, contact, contact sales and pricing contact forms on the site with confirmation emails and thank-you pages (W1-07)
- [ ] TASK-046 Demo booking: three-step form, Cal.com embed on step 3, `SchedulerConnector` with fake, webhook in with signature and deduplication, `/demo/booked` with calendar file (W1-06, ADR-015)
- [ ] TASK-047 Newsletter: double opt-in, topics, preferences by signed link, one-click unsubscribe, sub-processor change topic (W1-08)
- [ ] TASK-048 HubSpot `CrmConnector` with fake and contract tests: contacts, companies, deals by stage, notes; sync from outbox events; failures to console (ADR-014)
- [ ] TASK-049 Console: leads list (saved views, filters) and detail timeline, demos, CRM sync failures with retry, CSV export (admin, audited) (W1-10)
- [ ] TASK-050 `AiGateway`: Foundry client, fallback provider, prompt registry, structured outputs, prompt caching, refusal handling, `ai_calls`, daily budget, redaction; evaluation harness `pnpm eval <id>` (ADR-022)
- [ ] TASK-051 W-AI-03 lead summary in console and CRM note; evaluation set (AI.md)
- [ ] TASK-052 W-AI-04 `pnpm content:translate` with glossary (`terms.ts`), component and link preservation checks, draft/reviewed/stale states (AI.md, `SEO.md` §7)
- [ ] TASK-053 French translations of all W1 pages and UI strings, reviewed by a native speaker (W0-03)
- [ ] TASK-054 Arabic translations of all W1 pages and UI strings, reviewed by a native speaker; right-to-left QA of every template and Arabic screenshots (W0-02, W1-12)
- [ ] TASK-055 `retention.sweep` job for every table with personal data; rights requests in the console (export JSON, delete or anonymise, CRM propagation) (`SECURITY.md`)
- [ ] TASK-056 W1 launch checklist: legal texts in, SPF/DKIM/DMARC, status page link, Lighthouse and axe on all main pages, security headers scan, `TEST_PLAN.md` W0 and W1 sections run, production deploy with `SITE_MODE=early_access`

## Phase 4: Trial (W2)

- [ ] TASK-057 Paste `for-rentalos/` prompt into the RentalOS repository (Samarth) or confirm the endpoints exist; regenerate `packages/rentalos-client`; extend the RentalOS fake with signups, handoff and platform webhooks (`INTEGRATIONS.md` §1)
- [ ] TASK-058 Signup domain: `nextSignupState` reproducing WE-W12; tables `signups`, `email_codes`, `signup_events`, `domain_allowances`; disposable-domain list (W2-01)
- [ ] TASK-059 Signup API: start (Turnstile, no enumeration), verify code, signup cookie, company step, status polling, resume (W2-01, W2-03)
- [ ] TASK-060 Provisioning worker: RentalOS call with idempotency, retries for 30 minutes, `duplicate` and `failed` handling, staff alert, encrypted handoff URL (W2-02)
- [ ] TASK-061 RentalOS webhooks in: signature, timestamp, deduplication, lifecycle states, CRM stage updates (W2-04)
- [ ] TASK-062 Signup UI: steps, `CodeInput`, company form with country-driven currency and time zone, plan intent, sample data, terms; progress page; handoff redirect; resume page (W2-01, W2-03)
- [ ] TASK-063 Lifecycle emails day 1, day 3, trial ending, trial ended, with unsubscribe and skip rules (W2-04)
- [ ] TASK-064 Console signups: list by status, timeline, retry provisioning, allow domain, resend handoff after verification (W2-02)
- [ ] TASK-065 `SITE_MODE=trial` across all CTAs and JSON-LD; email to early-access leads who opted in, inviting them to start a trial (W2-07)
- [ ] TASK-066 Migration readiness check: browser header parsing (CSV, XLSX), `import-fields.ts` from RentalOS import schemas, W-AI-02 with evaluation set, result page and optional email (W2-05)
- [ ] TASK-067 ROI calculator: domain functions reproducing WE-W10 and WE-W11, page, email result with consent (W2-06)
- [ ] TASK-068 W2 release: end-to-end trial against RentalOS staging, penetration test of signup and console, `TEST_PLAN.md` trial section, switch production to `SITE_MODE=trial` when Samarth agrees

## Phase 5: Help centre and developers (W3)

- [ ] TASK-069 Content index: deploy manifest upload, signed `content/deployed` hook, `content.index` job, `content_chunks` with per-locale full-text and trigram indexes, search API (W3-01, ADR-021)
- [ ] TASK-070 Help centre: categories, article template with `appPath`, search UI with static fallback, "was this helpful", related articles, contact path (W3-01)
- [ ] TASK-071 `/help/index.json` signed with Ed25519, stable slug test, key publication for RentalOS (W3-02, ADR-020)
- [ ] TASK-072 First help articles for what RentalOS has built (getting started, organisation, users and roles, settings, customers, fleet) in en, fr, ar with screenshots (W3-01)
- [ ] TASK-073 Developer portal pages: overview, authentication, webhooks, conventions, SDKs (W3-03)
- [ ] TASK-074 API reference with Scalar from RentalOS's OpenAPI, snapshot fallback, version selector, token theming (W3-03, ADR-019)
- [ ] TASK-075 Developer guides: channel API booking site, receiving webhooks, pushing journals; TypeScript samples type-checked in CI (W3-03)
- [ ] TASK-076 Changelog with areas and releases, RSS, "What's new" link target for RentalOS (W3-04)
- [ ] TASK-077 Glossary with `DefinedTerm` data and links from module pages (W3-06)
- [ ] TASK-078 Guides section and the first four guides (`PAGES.md` §7)

## Phase 6: Site assistant (W3)

- [ ] TASK-079 Assistant API: retrieval, versioned prompt, output schema, citation filter, handover, rate limits, budget, transcript masking (W3-05, W-AI-01)
- [ ] TASK-080 `AssistantPanel`: drawer, AI marker, streaming answer, citations, handover buttons opening prefilled forms, keyboard and screen-reader support, right-to-left (W3-05)
- [ ] TASK-081 W-AI-01 evaluation set (150 en, 50 fr, 50 ar, 30 out-of-scope, prompt-injection cases) and CI smoke set (AI.md §5)
- [ ] TASK-082 Console assistant review (thumbs, flag wrong, add to evaluation set) and 30-day transcript deletion (W3-05)
- [ ] TASK-083 W3 release checklist and `TEST_PLAN.md` help, developers and AI sections

## Phase 7: Growth (W4)

- [ ] TASK-084 Case studies and logo wall gated by `references.ts` permissions; `/customers` shown in navigation only when at least one exists (W4-01)
- [ ] TASK-085 Comparison framework with `sources`, `lastChecked`, `legalApproval` frontmatter; first category comparison page (W4-02)
- [ ] TASK-086 Partner programme application form into the CRM (W4-03)
- [ ] TASK-087 Interactive product tour from screenshots with hotspots, keyboard accessible (W4-04)
- [ ] TASK-088 Hindi locale with Noto Sans Devanagari and reviewed translations of the main pages (W4-05)
- [ ] TASK-089 Cookieless A/B experiments for headlines and CTAs with recorded decisions (W4-06)
- [ ] TASK-090 Europe and United States region pages when Samarth opens those regions (W1-02)
- [ ] TASK-091 Performance pass with field data (Core Web Vitals p75), image and JavaScript budgets, CDN cache rules
- [ ] TASK-092 W4 release checklist and full `TEST_PLAN.md` run
