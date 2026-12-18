# RentalOS Website: Data Model

Core tables. A guide, not the final schema: the Drizzle schema in `packages/db` is the source of truth once written. Every table has `id uuid` (v7), `created_at`, `updated_at`; tables staff can edit also have `created_by`, `updated_by` and `version` (optimistic locking). The website is not multi-tenant (ARCHITECTURE.md), so there is no `tenant_id` and no row-level security; the app database user has no rights on `audit_log` updates or deletes.

## Conventions

- **Money:** `amount_minor bigint` plus `currency char(3)`. Never floats (calculator inputs stored with leads use the same rule).
- **Time:** `timestamptz` in UTC; the visitor's time zone stored as IANA name where needed (demo bookings).
- **Email:** stored as entered plus `email_normalised` (lower-case, trimmed; Gmail dots and plus-tags are **not** removed) with a unique index where one record per email is required.
- **Personal data:** columns marked PD below; each table states its retention, enforced by the worker job `retention.sweep` (daily).
- **Status:** text with a check constraint; transitions only through domain functions in `packages/domain`.
- **External ids:** `external_refs(record_type, record_id, system, external_id)` for HubSpot, Cal.com and RentalOS ids.

## Leads and forms

| Table | Key fields | Retention |
| --- | --- | --- |
| `leads` | email PD, email_normalised, name PD, company, country, phone PD (optional), fleet_size_band, business_lines text[], current_system, source (utm and referrer, first and last touch), locale, status (`new`, `contacted`, `qualified`, `customer`, `disqualified`), owner_staff_id, ai_summary | 24 months after last activity unless a customer; then anonymised |
| `form_submissions` | lead_id, kind (`demo`, `early_access`, `contact`, `contact_sales`, `partner`, `pricing_contact`, `migration_result`, `roi_result`), payload jsonb (validated per kind), idempotency_key unique, turnstile_ok, ip_hash, user_agent_hash | Same as lead |
| `consents` | lead_id or subscriber_id, purpose (`contact`, `marketing_email`, `activity_tracking`, `terms`), granted bool, text_version, locale, source_url, ip_hash, at; append-only | 6 years after withdrawal (proof of consent), then deleted |
| `lead_activity` | lead_id, type (`page_view`, `calculator`, `assistant`, `email_open` none, `form`), data jsonb, at | Only recorded with `activity_tracking` consent; 12 months |
| `demo_bookings` | lead_id, scheduler_booking_id, starts_at, ends_at, visitor_time_zone, status (`booked`, `rescheduled`, `cancelled`, `completed`, `no_show`), host_staff_id, meeting_url | Same as lead |

## Signups (W2)

| Table | Key fields | Retention |
| --- | --- | --- |
| `signups` | email PD, email_normalised, email_domain, locale, status (`started`, `verified`, `provisioning`, `provisioned`, `activated`, `onboarded`, `converted`, `duplicate`, `failed`, `expired`, `closed`), company jsonb (name, country, base_currency, fleet_size_band, business_lines, first_branch, time_zone), plan_intent, sample_data bool, terms_version, rentalos_tenant_id, rentalos_region, handoff_url_enc, handoff_expires_at, attempts, last_error, lead_id | Unverified signups deleted after 7 days; others follow the lead |
| `email_codes` | purpose (`signup`, `signup_resume`, `preferences`), subject_id, code_hash (Argon2id), expires_at (10 min), attempts (max 5), consumed_at | Deleted 24 hours after expiry |
| `signup_events` | signup_id, type, data jsonb, at; append-only (source for the console timeline and funnel) | Same as signup |
| `domain_allowances` | email_domain, allowed_by staff, reason, expires_at | Until expiry |

## Newsletter

| Table | Key fields | Retention |
| --- | --- | --- |
| `subscribers` | email PD, email_normalised unique, locale, status (`pending`, `confirmed`, `unsubscribed`, `bounced`), topics text[] (`product_updates`, `blog`, `sub_processor_changes`, `events`), confirm_token_hash, confirmed_at | Pending 7 days; unsubscribed kept as suppression (email hash only) |
| `email_suppressions` | email_hash (HMAC with `FIELD_HASH_KEY`), reason (`unsubscribed`, `bounced`, `complained`), at | Kept |
| `email_messages` | template, locale, to_hash, related record, provider_message_id, status, sent_at | 12 months |

## Content and AI

| Table | Key fields | Retention |
| --- | --- | --- |
| `content_chunks` | url, locale, kind (`page`, `module`, `ai`, `help`, `developers`, `trust`, `legal`, `blog`, `pricing`), title, heading_path, text, tsv tsvector (per-locale config: `english`, `french`, `simple` for Arabic), content_hash, deployed_at; GIN index on tsv, trigram index on title | Replaced on deploy |
| `plan_catalogue` | fetched_at, etag, hash, body jsonb (validated) | Last 20 versions |
| `assistant_conversations` | locale, page_url, ip_hash, started_at, handover kind, lead_id (only if the visitor later submits the opened form) | 30 days |
| `assistant_messages` | conversation_id, role, text (masked), citations text[], confidence, feedback (`up`, `down`, null), staff_flag (`wrong`, `good`, null) | 30 days |
| `ai_calls` | feature (`W-AI-01`…), prompt_id, prompt_version, model, input_tokens, output_tokens, cache_read_tokens, cost_minor (USD), latency_ms, outcome (`ok`, `refused`, `invalid_output`, `error`, `budget`), related id | 13 months |
| `ai_budget_days` | date, spent_minor, limit_minor | 13 months |
| `migration_check_stats` | date, source_system, record_type, count | Kept (no personal data) |

## Platform and staff

| Table | Key fields | Retention |
| --- | --- | --- |
| `staff_users` | entra_object_id, email, name, role (`admin`, `sales`, `editor`), status, last_sign_in_at | While employed |
| `staff_sessions` | staff_user_id, refresh_token_hash, family_id, expires_at, revoked_at | 30 days |
| `audit_log` | actor (staff id, `system`, `rentalos_webhook`), action, record_type, record_id, before jsonb, after jsonb (redacted), at; append-only | 6 years |
| `outbox_events`, `processed_events` | as RentalOS (id, type, occurred_at, actor, data, version; consumer + event id unique) | 30 days after processing |
| `inbound_webhooks` | source (`rentalos`, `scheduler`), event_id unique per source, type, received_at, signature_ok, processed_at, error | 90 days |
| `external_refs` | record_type, record_id, system, external_id; unique (system, external_id) | Same as record |
| `sync_logs` | system, operation, record, status, attempt, error, at | 90 days |
| `idempotency_keys` | key, route, request_hash, response jsonb, expires_at (24 h) | 24 hours |
| `site_settings` | key, value jsonb (validated), updated_by: only values that staff may change at runtime (for example `signup_paused`); `SITE_MODE` and `PRICING_PUBLISHED` stay in configuration so pages can be statically built | Kept |
