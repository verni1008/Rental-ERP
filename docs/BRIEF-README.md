# RentalOS Website: Claude Code Doc Set

17 December 2026 · Prepared for Samarth · Working product name "RentalOS" (the site reads the name and domain from configuration, so a rename is one change)

This folder is the full brief for building the **RentalOS website**: the public site that sells RentalOS and carries a prospect through it from end to end. They discover the product, learn every module and AI feature, check the price, book a demo or start a trial, get a real RentalOS workspace, and then find help and developer documentation. It is a **separate product in a separate repository**, built by a separate developer, on the **same tech stack and conventions as RentalOS**. It talks to RentalOS only through RentalOS's public and platform APIs, the same way the booking engine does.

Give the whole folder to Claude Code in an empty repository. Claude Code reads `CLAUDE.md` first and works through `TASKS.md` one pull request at a time.

## How to use it

1. Create an empty private GitHub repository, for example `rentalos-website`.
2. Copy everything in this folder into the repository root, except `for-rentalos/` (that prompt is for the RentalOS repository). TASK-001 moves the brief into `docs/`.
3. Open the repository in VS Code with Claude Code and paste:

   > Read CLAUDE.md, then README.md, idea.md and TASKS.md. Start TASK-001. Work one task per pull request and stop after each task to report.

4. After every task, Claude Code updates `TASKS.md` and `MEMORY.md`. When a business decision changes, give it a dated `UPDATE-<date>-prompt.md`, the same way as RentalOS.
5. When the website reaches Phase 4 (trial signup), paste `for-rentalos/UPDATE-2026-12-17-website-platform-api-prompt.md` into Claude Code in the **RentalOS** repository. It adds the plan catalogue, signup and platform webhook endpoints the website needs. Until then the website uses a RentalOS fake.

## Files and reading order

| File | What it holds | Who reads it |
| --- | --- | --- |
| `CLAUDE.md` | Short entry point for Claude Code | Claude Code, every session |
| `idea.md` | What the website is for, audiences, the end-to-end journey, scope, releases | Everyone first |
| `research.md` | Messaging evidence from the product research, buyer journey, competitor website patterns, SEO themes (hypotheses) | Before content or page decisions |
| `PRD.md` | Users, goals, release scope (W0–W4) with acceptance criteria | Before each release |
| `PAGES.md` | Every page and route: purpose, sections, data source, calls to action, release | Before each page task |
| `CONTENT.md` | Voice, claims rules, and the copy brief for all 24 modules, 16 AI features, segments and regions | Before writing any copy |
| `AI.md` | The website's AI features (site assistant, migration check, lead summary, translation drafts), guardrails and evals | Before any AI task |
| `ARCHITECTURE.md` | System design, modules, flows (signup to workspace), folder structure | Before any code |
| `DATA_MODEL.md` | Tables and key fields, retention per table | Before any schema change |
| `INTEGRATIONS.md` | RentalOS APIs, CRM, scheduler, email, analytics, bot protection | Before any integration task |
| `tech-stack.md` | Tools and pinned versions (same as RentalOS) and why | Before adding a dependency |
| `DESIGN.md` | Marketing design system built on RentalOS tokens | Before any UI task |
| `SEO.md` | URLs, locales, metadata, structured data, performance budgets | Every page task |
| `RULES.md` | Development rules | Every task |
| `SECURITY.md` | Security, privacy, consent and compliance | Every task touching data, forms or auth |
| `TEST_PLAN.md` | What must be tested | Every task |
| `TASKS.md` | 92 tasks in 8 phases (0 to 7), one pull request each | Every task |
| `WORKED_EXAMPLES.md` | Pricing calculator, yearly billing, add-ons, currency display and ROI examples the code must reproduce exactly | Every calculation task |
| `DECISIONS.md` | Architecture decision records (ADR-001 to ADR-024) | Before changing anything structural |
| `MEMORY.md` | Current state, updated after every task | Every session |
| `.env.example` | All environment variables | Setup |
| `for-rentalos/UPDATE-2026-12-17-website-platform-api-prompt.md` | Prompt for the RentalOS repository: public plan catalogue, trial signup, platform webhooks, help links | When the website starts Phase 4 |

## Decisions I made that you may want to change

They are recorded as ADRs and can be changed with a new ADR. The first four matter most.

1. **What "the website" is** (ADR-002). It is the marketing, sales, trial-signup, help and developer site for RentalOS. It is **not** a car-booking site for your tenants' customers (the booking engine does that), and it does **not** run subscription billing (RentalOS's `platform-billing`, RentalOS TASK-184, owns plans, invoices and payment; the website shows prices and starts trials).
2. **Separate repository, same stack, no shared code** (ADR-001, ADR-003). Next.js, NestJS, PostgreSQL, Redis/BullMQ, TypeBox + Ajv, Drizzle, Tailwind with the RentalOS design tokens, Azure. Token values and conventions are copied, not imported, until a shared package is clearly worth publishing. Same rule as RentalOS and the booking engine.
3. **Honest launch mode** (ADR-010). RentalOS is still being built: R0 is done and R1 is in progress (customers and vehicles are done; reservations, agreements and money are next). The site therefore starts in `early_access` mode. Every feature carries a status (`available`, `pilot`, `in_development`, `planned`) from one data file. Calls to action are "Request early access" and "Book a demo" until you switch `SITE_MODE` to `trial`. No invented customers, logos, quotes or numbers, ever.
4. **The trial creates a real RentalOS workspace** (ADR-011). The website verifies the email (one-time code) and collects company details. It then asks RentalOS to create the tenant through a platform API and sends the person to RentalOS through a single-use link, where they set a password and authenticator. The website never stores passwords. RentalOS needs the endpoints in `for-rentalos/`.
5. **Prices come from RentalOS** (ADR-012). Plans, prices, minimums, add-ons and which features each plan has are read from RentalOS (`GET /v1/public/plans`, built from its `FEATURES` catalogue), with a committed snapshot as fallback. The website never keeps its own price list. The prices in `idea.md` §6.1 of the RentalOS brief are still estimates, so the pricing page shows them only when `PRICING_PUBLISHED=true`.
6. **Content in Git as MDX, in en, fr and ar** (ADR-006). No CMS at the start. Typed frontmatter is validated with TypeBox. AI drafts the translations and a person reviews them in the pull request.
7. **Third parties chosen for you, behind interfaces** (ADR-014 to ADR-018). HubSpot (free CRM) for leads. Cal.com for demo scheduling. Umami (self-hosted, cookieless) for analytics. Cloudflare Turnstile for bot checks on forms. Azure Communication Services for email. Microsoft Entra ID for staff sign-in to the console. Each one has a fake and can be swapped.
8. **The developer portal and help centre live on the website** (ADR-019, ADR-020). The developer portal covers RentalOS TASK-183 (public API docs site). RentalOS's in-app help links to `/help`, and RentalOS AI-15 can read the help index the website publishes.

## Open questions for Samarth

1. Final product name and domain. Until then `SITE_NAME=RentalOS` and `SITE_URL=https://rentalos.example`.
2. Prices. Confirm the plan prices, minimums and add-on units from RentalOS `idea.md` §6.1 before `PRICING_PUBLISHED=true`. Add-ons in particular: are they charged on every vehicle in the fleet, or only on the vehicles or drivers that use them? `WORKED_EXAMPLES.md` assumes only those that use them.
3. Trial terms. The brief assumes 14 days, Growth features, no card, sample data optional, and one trial per company domain. Change in ADR-011 if you want something else.
4. CRM, scheduler, analytics and staff sign-in choices (point 7). Change any of them before Phase 3.
5. Region for website data (leads, signups). The brief assumes Azure West Europe (GDPR-friendly). Tenant data stays wherever RentalOS puts it.
6. Who writes the legal texts (terms, privacy, DPA, cookie policy). The site renders them; a lawyer must write them.
7. Comparison pages that name competitors (`/compare/...`) are off until a lawyer has reviewed them (W4).
