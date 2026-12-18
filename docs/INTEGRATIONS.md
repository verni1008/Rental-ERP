# RentalOS Website: Integrations

All integrations live in `apps/api/src/modules/<module>/infra` behind interfaces, run in the worker where they are not needed in the request, have a fake in `packages/testing` and a contract test against recorded responses, and log every call in `sync_logs`. Secrets are in Key Vault, never in code or logs.

## 1. RentalOS (the most important)

The website is a client of RentalOS, like the booking engine. RentalOS must add the endpoints marked **new**; the prompt for the RentalOS repository is `for-rentalos/UPDATE-2026-12-17-website-platform-api-prompt.md`. Until they exist, `packages/testing` provides a RentalOS fake with the same contract, and the site runs against it locally and in CI.

| Direction | What | Endpoint | Auth | Status in RentalOS |
| --- | --- | --- | --- | --- |
| Website ← RentalOS | Plan catalogue: plans, prices (USD minor units), minimums, yearly rule, add-ons and their units, trial length, features per plan from `FEATURES` | `GET /v1/public/plans` (ETag, cacheable) | None (public) | **new** |
| Website ← RentalOS | OpenAPI document for the developer portal and for generating `packages/rentalos-client` | `GET /openapi.json` (exists, served by RentalOS) or the published `openapi.yaml` at `RENTALOS_OPENAPI_URL` | None | exists |
| Website → RentalOS | Create a trial workspace: company name, country, base currency, time zone, fleet size band, business lines, plan intent, sample data, owner email, owner locale, terms version, source; returns tenant id, region, single-use handoff URL and expiry | `POST /v1/platform/signups` with `Idempotency-Key` = website signup id | OAuth 2.0 client credentials, platform client with scope `platform:signup` | **new** |
| Website → RentalOS | Read signup status; new handoff link after the website re-verified the email | `GET /v1/platform/signups/{id}`, `POST /v1/platform/signups/{id}/handoff` | Same | **new** |
| RentalOS → Website | Lifecycle: `platform.tenant.activated` (owner finished sign-in setup), `platform.onboarding.completed`, `platform.trial.ending` (3 days before), `platform.subscription.started` (plan, vehicles), `platform.tenant.closed` | Webhooks to `POST /v1/webhooks/rentalos` on the website API, signed as RentalOS ADR-041 (HMAC SHA-256, timestamp, 5-minute tolerance), retried 72 hours | Signature | **new** (platform-level subscription) |
| RentalOS → Website | Help index for AI-15 and stable help links for in-app help | RentalOS reads `GET {SITE_URL}/help/index.json`; links to `{SITE_URL}/help/<category>/<article>` (in `RENTALOS_HELP_BASE_URL` there) | Signed feed (Ed25519 signature header; public key in RentalOS config) | **new** on the RentalOS side (TASK-141 there) |
| Website → RentalOS | Screenshots of the demo tenant for the site (developer tool, not production) | Playwright script signs in to RentalOS staging as the demo owner | Staging test account | exists (`pnpm seed:dev` "Demo Rentals") |

Rules:

- The website treats every RentalOS response as untrusted input: validate with TypeBox + Ajv schemas in `packages/rentalos-client` (generated from RentalOS's OpenAPI, then compiled once).
- Map RentalOS problem details (`code`) to signup states: `signup_exists` → `duplicate`, `domain_blocked` → `failed` with message, `validation_failed` → show field errors (should not happen; log as a bug), `5xx`/timeout → retry.
- Never send RentalOS anything the visitor did not enter in the signup form.
- RentalOS region: RentalOS decides the region from the country (its ADR-008); the website displays it.

## 2. CRM: HubSpot first (`CrmConnector`)

Interface: `upsertContact(lead)`, `upsertCompany(lead)`, `upsertDeal(lead, stage)`, `addNote(record, text)`, `addTimelineEvent(record, event)`, `verifyWebhook` (not used at first).

- HubSpot free CRM through a private app token (scopes: contacts, companies, deals, notes); stages: `new lead`, `demo booked`, `trial started`, `trial activated`, `customer`, `lost`.
- Every push is idempotent by `external_refs`; failures retry with backoff for 24 hours, then show in the console as "CRM sync failed" with retry.
- The website database stays the source of truth for consent; HubSpot gets the consent flags, not the consent records.
- Swap to another CRM by writing a new adapter; no CRM ids outside `external_refs`.

## 3. Demo scheduling: Cal.com first (`SchedulerConnector`)

- Cal.com (cloud or self-hosted) event types: "RentalOS demo (30 min)" in en, fr, ar hosts; embedded inline on `/demo` step 3 with the lead's name, email and a signed `leadRef` prefilled.
- Webhooks `BOOKING_CREATED`, `BOOKING_RESCHEDULED`, `BOOKING_CANCELLED`, `MEETING_ENDED` to `POST /v1/webhooks/scheduler`, verified with the Cal.com webhook secret, linked to the lead by `leadRef`.
- Fallback: if the embed fails to load, show "We will email you times" and create the lead with `wants_demo`.
- The embed sets cookies: listed in the cookie policy; loaded only on step 3 after the visitor clicks "Pick a time".

## 4. Email: Azure Communication Services (`EmailSender`)

- ACS Email in Azure; Mailpit locally (SMTP), the same as RentalOS.
- Templates in `apps/api/src/modules/email/templates/<template>.<locale>.ts` (code-defined, safe merge fields, HTML-escaped, as RentalOS ADR-046): `signup.code`, `signup.ready`, `signup.delayed`, `signup.resume_code`, `lifecycle.day1`, `lifecycle.day3`, `lifecycle.trial_ending`, `lifecycle.trial_ended`, `demo.confirmed`, `form.received`, `newsletter.confirm`, `migration.result`, `roi.result`, `staff.alert`.
- Every marketing or lifecycle email has `List-Unsubscribe` and `List-Unsubscribe-Post: List-Unsubscribe=One-Click`; transactional emails (codes, demo confirmations) do not.
- Bounces and complaints from ACS events (Event Grid) add to `email_suppressions`.
- SPF, DKIM and DMARC (`p=quarantine` at launch, `reject` after 30 days clean) for the sending domain.

## 5. Bot protection: Cloudflare Turnstile

- Invisible or managed widget on every public form and signup step 1; server-side verification in the `forms` and `signups` modules with the action name; token single use.
- Front Door WAF managed rules and rate limiting in front of `/api/*` as a second layer.
- If Turnstile is unreachable, forms fall back to a stricter rate limit and a honeypot field and mark the submission `turnstile_ok = false` for review.

## 6. Analytics: Umami (self-hosted, cookieless)

- Umami on Azure Container Apps with its own PostgreSQL database (same Flexible Server, separate database and user).
- No cookies, no cross-site tracking, IPs not stored; events: `cta_click`, `form_start`, `form_submit`, `calculator_use`, `assistant_open`, `signup_step`, `lang_switch`.
- Lead-level activity (`lead_activity`) is recorded only when the visitor ticks "Let RentalOS use my visit to tailor the demo" on a form (consent `activity_tracking`); then the site sends that visitor's subsequent page views with the lead reference.
- Do not add Google Analytics, Meta Pixel, LinkedIn Insight or other ad trackers without an ADR and a consent manager.

## 7. Staff sign-in: Microsoft Entra ID

- OIDC (authorization code with PKCE) for `/console`; allowed tenant id and group-to-role mapping (`admin`, `sales`, `editor`) in configuration; MFA enforced by Entra conditional access.
- The API issues its own short-lived session for the console (15-minute access token, rotating refresh token, `HttpOnly`, `Secure`, `SameSite=Lax`), same pattern as RentalOS ADR-036.

## 8. Other

| Type | Choice | Purpose |
| --- | --- | --- |
| Status page | Hosted status page (Better Stack or Instatus, Samarth to choose) | Link only; shows RentalOS and website status |
| Media | Azure Blob + Front Door; images optimised at build (`sharp`) into AVIF and WebP with widths 480–2400 | Screenshots, illustrations, OG images |
| Maps | None at launch (no maps on the website) | — |
| WhatsApp | `wa.me` link to the RentalOS business number when it exists | Contact and demo pages |
| Fonts | Self-hosted Fontsource (Inter, Noto Sans Arabic, later Noto Sans Devanagari) | No Google Fonts calls |

## 9. Rules for every integration

- Implement the interface, a fake, and a contract test with recorded responses.
- Idempotent and resumable jobs; dead letters visible in the console with retry.
- Respect provider rate limits; back off on 429 and 5xx.
- Never log secrets, tokens, codes or full personal data.
