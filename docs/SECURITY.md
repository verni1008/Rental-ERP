# Security, Privacy and Compliance Requirements

The website sells a product whose promise includes security and privacy. It must meet the same bar as RentalOS where it applies, and be stricter about public forms.

## Authentication

- **Visitors** have no accounts. Signup and preference changes use an email one-time code: 6 digits, Argon2id-hashed, 10-minute expiry, 5 attempts, resend after 60 seconds, at most 5 codes per email per hour and 20 per IP per hour (same pattern as RentalOS customer codes).
- After verification, the signup is bound to an `HttpOnly`, `Secure`, `SameSite=Lax` cookie holding a signed, 60-minute signup token (audience `website-signup`); every later step checks it.
- **Staff** sign in to `/console` with Microsoft Entra ID (OIDC, PKCE); MFA enforced by Entra; the API issues a 15-minute access token and a rotating refresh token with reuse detection (RentalOS ADR-036 pattern). Roles: `admin`, `sales`, `editor`.
- **RentalOS client**: OAuth 2.0 client credentials with a platform client restricted to `platform:signup`; secret in Key Vault; token cached until expiry.
- **The website never stores or sees passwords** for RentalOS. The handoff URL from RentalOS is single use, short-lived, encrypted at rest and deleted after first read.

## Authorisation (console)

- `sales`: leads, demos, signups (read, retry, resend handoff), assistant transcripts.
- `editor`: assistant transcripts (flag answers), content status view.
- `admin`: everything plus staff users, domain allowances, site settings, exports.
- Exports of leads (CSV) are `admin` only, audited, and rate limited.

## Public endpoint protection

- Turnstile verification on every form and signup step 1; honeypot field; minimum fill time (3 seconds).
- Rate limits (Redis): per IP, per email and global per form; 429 with `Retry-After`.
- Front Door WAF with managed rule set and bot protection in front of `/api/*`.
- Request size limits (16 KB for forms; 64 KB for the migration check headers payload); unknown fields rejected.
- No account enumeration: signup step 1 always answers "We sent a code if the address can receive email"; duplicates are revealed only after the code is verified.
- Disposable email domains blocked on signup (maintained list); free-mail domains allowed with a review flag.

## Webhooks in

- RentalOS: HMAC SHA-256 over `timestamp.body` with the shared secret, 5-minute tolerance, constant-time compare, event id deduplicated in `inbound_webhooks`.
- Scheduler: the provider's signature scheme; same deduplication.
- Webhook endpoints accept only POST with JSON up to 256 KB and never call back to user-supplied URLs.

## Data protection and privacy

- **Role:** for website visitors and prospects, RentalOS (the company) is the **controller**. For tenant data inside RentalOS it is the processor (RentalOS `SECURITY.md`). The website privacy notice covers the website; the DPA covers the product.
- **Minimisation:** forms ask only for what `PAGES.md` lists; phone optional; no date of birth, no ID numbers, ever.
- **Consent:** separate, unticked checkboxes for marketing email and for activity tracking; consent text versioned; each grant or withdrawal stored in the append-only `consents` table with text version, locale, URL and time.
- **Analytics:** cookieless (Umami), no IP storage; lead-level activity only with consent.
- **Retention:** per table in `DATA_MODEL.md`, enforced daily by `retention.sweep`, with tests.
- **Rights requests:** access, correction, deletion and objection by email to the privacy address; staff handle them in the console (`admin`): export a lead's data as JSON, delete or anonymise (keeping consent proofs and email suppression hashes as the law allows), and propagate deletion to the CRM through the connector.
- **Laws:** GDPR and UK GDPR, India DPDP Act 2023, UAE PDPL, Saudi PDPL, Mauritius Data Protection Act 2017, South Africa POPIA. A lawyer confirms the privacy notice and lawful bases per form before launch.
- **Field encryption:** handoff URLs and any stored tokens encrypted with `FIELD_ENCRYPTION_KEY` (Key Vault); email hashes for suppression with `FIELD_HASH_KEY`.
- **Transfers:** data stored in Azure West Europe (to confirm with Samarth); sub-processors (HubSpot, Cal.com, Cloudflare, Microsoft, Anthropic via Microsoft Foundry, the status page provider) listed on `/trust/sub-processors` with locations.

## Secrets

- Azure Key Vault with Managed Identity from Container Apps; `.env` only for local development.
- Secret scanning (gitleaks) in CI and on push.

## Front end

- Content Security Policy with nonces (as RentalOS `apps/web`): `default-src 'self'`; scripts from self plus `challenges.cloudflare.com` (Turnstile) and the Umami host; frames only `challenges.cloudflare.com` and the scheduler origin (on `/demo` only); `frame-ancestors 'none'`; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`.
- HSTS with preload, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` denying camera, microphone, geolocation, payment.
- MDX is compiled at build from our repository only; no user content is ever rendered as MDX or HTML; assistant answers render as plain text with links (allow-listed to the site's own URLs).
- CSRF: the console uses `SameSite=Lax` cookies plus a double-submit token on mutations; public forms are protected by Turnstile and idempotency keys.

## AI

- Prompt-injection defences as in `AI.md`: visitor and retrieved content are labelled data; no write tools; citations restricted to retrieved URLs; output validated by schema.
- No secrets, tokens, codes or consent records in prompts; personal data masked in AI logs.
- AI provider terms: no training on our data.

## Logging, monitoring and response

- Structured logs with request id; no personal data (emails hashed), no codes or tokens.
- Alerts: form error rate, signup failure rate, RentalOS provisioning failures, webhook signature failures, Turnstile failure spikes, AI budget at 80%, unusual export volume.
- Incident response shared with RentalOS (same plan); breach notification within legal deadlines (GDPR 72 hours).
- `/.well-known/security.txt` with a security contact and a vulnerability disclosure policy page under `/trust/security`.

## Secure development

- Dependabot, `pnpm audit`, CodeQL, container image scanning in CI.
- A penetration test of the signup flow and console before `SITE_MODE=trial` in production; fix critical and high findings first.
