# Development Rules

These rules apply to every change, by a person or an AI assistant. They follow RentalOS's rules so a developer can move between the two repositories without surprises.

## General

- TypeScript strict mode. No `any` unless commented with a reason.
- Follow `ARCHITECTURE.md`, `DATA_MODEL.md`, `DESIGN.md`, `SEO.md`, `SECURITY.md`, `CONTENT.md` and `DECISIONS.md`.
- Build only what `TASKS.md` and the referenced sections of `PRD.md` and `PAGES.md` ask for. If something is unclear or out of scope, stop and ask.
- Do not change a decision in `DECISIONS.md` without asking. If a decision must change, propose a new ADR.
- Reuse existing components, services and utilities. Do not duplicate logic.
- Do not add a dependency without saying why in the pull request; prefer what `tech-stack.md` lists. Never add Zod, class-validator, Joi or Yup.
- Do not modify unrelated files or reformat files you did not otherwise change.
- Never copy code from the RentalOS repository by importing it. Conventions and token values may be copied by hand, with a note of the source and date.

## Before coding

- Read `MEMORY.md` for the current state and `TASKS.md` for the next task.
- Read the page spec in `PAGES.md`, the copy brief in `CONTENT.md`, the tables in `DATA_MODEL.md` and the acceptance criteria in `PRD.md` that the task references.
- Inspect existing code before writing new code.
- For any task touching more than a few files, write a short plan in the pull request description first.

## Content and claims

- No hard-coded text in components: UI strings in `packages/i18n`, page text in MDX per locale.
- Feature mentions go through the `Feature`, module or AI components so status and plan badges render from data (`CONTENT.md` §2).
- No prices in MDX or components; prices only from the plan catalogue through `Price` and the calculator.
- No customer names, logos, quotes, numbers or certifications without the data entry and permission that `CONTENT.md` requires.
- `pnpm content:check` must pass. Never weaken a check to make content pass; fix the content or ask.
- Legal and trust texts change only with Samarth's approval recorded in the pull request.

## Module boundaries (API)

- Import another module only through its `index.ts`. Never query another module's tables.
- Cross-module reactions happen through events from the outbox, handled idempotently.
- Calculations (pricing calculator, yearly billing, add-ons, currency display, ROI, signup state transitions) live in `packages/domain` as pure functions with tests and worked examples.

## API

- Change TypeBox schemas in `packages/api-contract` first, regenerate `openapi.yaml` and `packages/sdk-js`, then implement.
- Validate every body, query and parameter with Ajv (compiled once, unknown fields rejected), bound to the contract route as RentalOS ADR-032 does.
- `Idempotency-Key` required on every public form POST and every signup step that creates or changes state.
- Errors as RFC 9457 problem details with a stable `code`.
- Every state change writes an audit entry (when made by staff or a webhook) and an outbox event in the same transaction.
- Public endpoints: Turnstile verification and rate limits per IP and per email before any write.

## RentalOS client

- Call RentalOS only through `packages/rentalos-client` (generated from RentalOS's OpenAPI, validated with Ajv).
- Never call RentalOS from a page render path; plan catalogue goes through the `catalogue` module and the site's build or revalidation.
- Provisioning calls run in the worker with the website signup id as `Idempotency-Key`.

## Data

- Money as integer minor units plus currency; no floats.
- Times in UTC; visitor time zone only for display and scheduling.
- Migrations are backward compatible (expand, migrate, contract). Never edit an applied migration.
- Every table with personal data has a retention rule in `DATA_MODEL.md` and in the `retention.sweep` job, with a test.

## AI

- All LLM calls go through `AiGateway`. No direct SDK calls elsewhere.
- Prompts are versioned files in `apps/api/src/modules/ai/prompts/` with an id and version.
- Structured outputs with a TypeBox-generated JSON Schema, then Ajv validation.
- Visitor text and retrieved content are passed as clearly marked data; the assistant has no write tools.
- Every AI feature has an evaluation set in `evals/<feature-id>/` and must pass it before the task is done.
- Every page still works when AI is off.

## UI

- Follow `DESIGN.md`; tokens only, no hard-coded colours, fonts, radii or shadows; logical properties only (copy RentalOS's ESLint rule).
- Every page: responsive from 360 px, right-to-left, keyboard accessible, loading and error states for every interactive part.
- React Server Components by default; a client component needs a reason (interaction or browser API).
- Images through the shared `Image` wrapper (sizes, formats, alt required).
- Forms use React Hook Form with the Ajv resolver against the same TypeBox schemas as the API.
- Respect the performance budgets in `SEO.md`.

## Security

- Follow `SECURITY.md`. Never commit secrets; keep `.env.example` current.
- Never store passwords or card data; never log codes, tokens or full personal data.

## Testing

- Unit tests for logic, integration tests (Testcontainers) for endpoints and repositories, Playwright for flows (with axe), Lighthouse CI for budgets, content checks for claims and links.
- Calculations keep their worked examples passing (`WORKED_EXAMPLES.md`).
- Run `pnpm turbo lint typecheck test`, `pnpm content:check` (and `pnpm eval <id>` for AI tasks, `pnpm lhci` for page tasks) before saying a task is done.
- Never skip, disable or delete a test to make the build pass. Fix flaky tests at the cause, never by raising timeouts.
- Tick the relevant items in `TEST_PLAN.md`.

## Git

- One branch per task: `task-<number>-<short-name>`.
- Conventional Commits (`feat(pricing): add yearly billing to the calculator`).
- One pull request per task with what changed, screenshots for UI (en and ar), and how it was tested. CI must be green before merge. Never commit to `main` directly.

## After each task

- Tick the task in `TASKS.md`.
- Update `MEMORY.md`: status, completed, next task, known issues.
- Add an ADR to `DECISIONS.md` if a lasting decision was made.
