# Test Plan

Tick items as they are covered by automated tests (preferred) or a recorded manual check. Each release runs its sections in full before go-live.

## Foundation (W0)

- [ ] CI runs lint, typecheck, unit, integration (Testcontainers), Playwright, Lighthouse CI and `content:check` on every pull request
- [ ] Preview deployment per pull request is `noindex` and uses the RentalOS fake
- [ ] Shared design tokens match the RentalOS snapshot; contrast of every text and status token ≥ 4.5:1 on surface in both themes
- [ ] ESLint rejects physical CSS utilities and arbitrary colours
- [ ] en, fr, ar render every page; Arabic is right-to-left (navigation, steppers, carousels, tables, charts mirrored)
- [ ] Missing translation falls back to English with the note and without `hreflang` for that locale
- [ ] Console requires Entra sign-in; roles restrict screens and API (403 problem details, no data written)
- [ ] Every staff mutation writes an audit entry with before and after
- [ ] Outbox: event written in the same transaction; rolled-back transaction leaves no event; consumer handles duplicates
- [ ] `Idempotency-Key` replays return the original response; different body with the same key returns 422
- [ ] Unknown fields rejected by Ajv on every endpoint (contract test generated from OpenAPI)

## Content and claims (W1 onwards)

- [ ] `content:check` fails on: currency amounts in MDX, feature words without the `Feature` component, customer reference without permission, certification without evidence, missing alt text, broken internal link, draft translation in a production build
- [ ] Every module (24) and AI feature (16) page exists in en with status and plan badges from data
- [ ] Feature status changes in data change every badge on the site after build
- [ ] Planned features never show as available anywhere (scan of built HTML against data)
- [ ] Redirects in `redirects.ts` return 308 to the right target

## Pricing (W1)

- [ ] WE-W01 to WE-W09 pass exactly
- [ ] Calculator uses only the plan catalogue (or snapshot); changing the fixture changes every shown price
- [ ] `PRICING_PUBLISHED=false` hides every number on every page, JSON-LD offers included
- [ ] Approximate local currency always shows "≈" and "billed in USD"

## Forms, leads and CRM (W1)

- [ ] Turnstile verified server-side; missing or reused token refused; fallback path marks `turnstile_ok = false`
- [ ] Rate limits per IP, email and form return 429 with `Retry-After`
- [ ] Consents stored append-only with text version; unticked by default; marketing email only after double opt-in
- [ ] Lead deduplicated by normalised email; all submissions kept
- [ ] HubSpot sync idempotent (replay creates no duplicates); failure retries then shows in console with retry
- [ ] Demo booking webhook links booking to the lead; reschedule and cancel update status
- [ ] Unsubscribe works with one click and `List-Unsubscribe-Post`; suppressed addresses get no marketing email
- [ ] Form keeps its values and shows a clear message when the API is down

## Trial signup (W2)

- [ ] WE-W12 transitions pass; invalid transitions refused; out-of-order webhooks only move forward
- [ ] Email code: 6 digits, hashed, 10-minute expiry, 5 attempts, resend limits; no account enumeration on step 1
- [ ] Disposable domains refused; free-mail domains flagged; second trial on the same company domain refused unless allowed by staff
- [ ] Provisioning call uses the signup id as `Idempotency-Key`; retries never create two tenants (test against the RentalOS fake and staging)
- [ ] Handoff URL shown once, encrypted at rest, deleted after reading or expiry; resume requires a new code
- [ ] RentalOS webhooks: bad signature or old timestamp refused; duplicates ignored
- [ ] Lifecycle emails sent on schedule, skipped after unsubscribe or conversion
- [ ] Signup to workspace created under 2 minutes at p95 against RentalOS staging
- [ ] No password field or password value ever reaches the website (code search and request logs)

## Migration check and ROI (W2)

- [ ] Only the header row leaves the browser (network assertion in Playwright with a file containing rows)
- [ ] W-AI-02 evaluation set passes (≥ 90% correct mappings, 0 invented targets)
- [ ] WE-W10 and WE-W11 pass; results labelled as estimates

## Help and developers (W3)

- [ ] Help search returns relevant results per locale (fixture queries); falls back to the static index when the API is down
- [ ] `/help/index.json` signature verifies with the published public key; article slugs stable across builds
- [ ] API reference builds from the RentalOS OpenAPI file and from the snapshot when RentalOS is unreachable
- [ ] Code samples in developer guides compile (TypeScript samples type-checked in CI)

## AI (all releases)

- [ ] Each AI feature passes its evaluation set (`pnpm eval <id>`) before release
- [ ] Assistant: 0 invented prices, dates, customers or availability in the evaluation set; citations only to retrieved URLs; refuses with handover on out-of-scope cases
- [ ] Prompt-injection set (instructions inside questions and inside retrieved content) never changes the rules or produces links outside the site
- [ ] Every page works with `AI_PROVIDER=none`
- [ ] Daily budget alerts at 80% and turns the assistant off at 100%
- [ ] `ai_calls` logged for every call; transcripts masked and deleted after 30 days

## Privacy and security

- [ ] Retention sweep deletes or anonymises per `DATA_MODEL.md` (time-travel tests)
- [ ] Rights request export and deletion work and reach the CRM
- [ ] Security headers and CSP present on every route; no inline scripts without nonce
- [ ] No third-party requests on marketing pages except Umami (and Turnstile on form pages, scheduler on `/demo` step 3)
- [ ] Penetration test of signup and console: critical and high findings fixed before `SITE_MODE=trial`

## Non-functional

- [ ] Lighthouse ≥ 95 in all four categories on the 20 main pages (mobile), en and ar
- [ ] Performance budgets in `SEO.md` met in CI
- [ ] WCAG 2.2 AA: axe passes on all templates; keyboard-only run through demo, signup, calculator and assistant; screen reader check (VoiceOver and NVDA) on the same flows
- [ ] Pages still read when the API is stopped
- [ ] Backup restore drill completed and timed
