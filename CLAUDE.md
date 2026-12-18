# Instructions for Claude Code

This repository is the RentalOS website: the public marketing, sales, trial-signup, help and developer site for RentalOS (a multi-tenant SaaS back office for car rental, leasing, chauffeur and fleet businesses, with AI in every module). It is a separate product from RentalOS and talks to it only through RentalOS's public and platform APIs. Before any change:

1. Read `docs/RULES.md` and follow it.
2. Read `docs/MEMORY.md` for the current state and `docs/TASKS.md` for the next task.
3. Read the parts of `docs/PRD.md` (acceptance criteria), `docs/PAGES.md` (page spec), `docs/CONTENT.md` (copy and claims rules), `docs/DATA_MODEL.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, `docs/SEO.md`, `docs/SECURITY.md` and `docs/DECISIONS.md` that the task touches.
4. AI work: read `docs/AI.md` first. Integrations (RentalOS, CRM, scheduler, email): read `docs/INTEGRATIONS.md`. Calculations: `docs/WORKED_EXAMPLES.md` must pass exactly.
5. Background: `docs/idea.md`, `docs/research.md`, `docs/tech-stack.md`.

The brief lives in `docs/`; this file stays at the root.

Key rules: TypeBox + Ajv only (no Zod); modules talk only through `index.ts` and events; money in integer minor units; never claim a feature, customer, number or certification that is not true (feature status comes from `content/data/feature-status.ts`); prices come from RentalOS, never typed into pages; the website never stores passwords or card data; every LLM call goes through `AiGateway`; the site assistant answers only from published site content and never promises prices, dates or terms beyond it; no hard-coded text (en, fr, ar with right-to-left).

Work one task at a time: plan, implement, test, update `docs/TASKS.md` and `docs/MEMORY.md`, then stop and report.

Layout: code is in `backend/` and `frontend/` (ADR-025).

Common commands (once set up): `pnpm install`, `docker compose up -d`, `pnpm turbo dev`, `pnpm turbo lint typecheck test`, `pnpm db:migrate`, `pnpm content:check`, `pnpm eval <feature-id>`, `pnpm lhci`.
