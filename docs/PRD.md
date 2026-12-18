# RentalOS Website: Product Requirements

## Product

The public website for RentalOS: marketing, pricing, demo and trial signup, help centre, developer portal and trust centre, with a small staff console. See `idea.md` for the why and `PAGES.md` for every page.

## Users

| User | Main jobs | Main surfaces |
| --- | --- | --- |
| Prospect (owner, manager, finance, IT) | Learn, compare cost, trust, book a demo, start a trial | Public pages, pricing, assistant, forms |
| Trial user | Create a workspace and get into RentalOS | Signup flow, emails |
| RentalOS customer (staff of an operator) | Find help, read API docs, see changes | Help centre, developer portal, changelog |
| Partner (OTA, accounting, telematics, reseller) | Integration docs, partner application | Developers, integrations, partners |
| RentalOS sales (us) | Work leads, run demos, see trial progress | Staff console, CRM, scheduler |
| RentalOS content editor (us) | Write and translate pages, blog and help | Git pull requests with preview deployments |
| RentalOS admin (us) | Site mode, retries of failed signups, assistant review | Staff console |

## Goals

1. Every module and AI feature of RentalOS is explained on the site, with its true status and plan.
2. A prospect can get from first visit to a working RentalOS workspace without talking to anyone (once `SITE_MODE=trial`).
3. Sales get every lead with context (pages seen, calculator inputs, assistant summary) in the CRM within a minute.
4. The site is fast, accessible, multilingual and private by default.

## Release plan and acceptance criteria

Criteria IDs (W1-01 …) are referenced by `TASKS.md` and `TEST_PLAN.md`.

### W0 Foundation

- W0-01 Monorepo, CI (lint, typecheck, unit, integration, Playwright, Lighthouse CI, content check), preview deployment per pull request.
- W0-02 Design system on RentalOS tokens with marketing components; light and dark; en, fr, ar with right-to-left.
- W0-03 Content pipeline: MDX with TypeBox-validated frontmatter per content type, per locale; missing translations fall back to English with a visible note and `hreflang` only for real translations.
- W0-04 Site shell: header with mega menu, language switcher, footer, cookieless analytics, 404 and 500 pages, `robots.txt`, sitemaps, `security.txt`.
- W0-05 Staff console behind Microsoft Entra ID sign-in with roles (`admin`, `sales`, `editor`), audited.
- W0-06 Feature status and plan data: one source (`content/data/feature-status.ts` plus the RentalOS plan catalogue) drives every badge on the site.

### W1 Launch (early access)

- W1-01 Home, product overview, seven product area pages, module index and 24 module pages, AI overview and 16 AI feature pages, apps page, fair damage page, migration page, roadmap.
- W1-02 Six segment pages and five region pages (Europe and US pages hidden until those regions are open).
- W1-03 Pricing page with plan cards, add-ons, full comparison table and calculator that reproduces WE-W01 to WE-W09; prices from RentalOS (or the committed snapshot); hidden behind "Talk to us about pricing" when `PRICING_PUBLISHED=false`.
- W1-04 Integrations directory with filters (category, region, status) and one page per integration.
- W1-05 Company pages (about, contact, careers, press), trust centre (security, privacy, AI principles, sub-processors, data residency, compliance) and legal pages rendered from lawyer-provided MDX.
- W1-06 Demo booking: form, qualification fields, scheduler slot, confirmation email with calendar invite, lead in CRM within 60 seconds.
- W1-07 Early access request, contact sales and contact forms with Turnstile, rate limits, consent capture and confirmation emails.
- W1-08 Newsletter with double opt-in, preference centre and one-click unsubscribe.
- W1-09 Blog with categories, authors, RSS, and Open Graph images generated per post.
- W1-10 Staff console: leads list and detail (source, pages viewed, form answers, consent, CRM link), demo bookings, CSV export with audit.
- W1-11 Content check in CI fails on: a feature mentioned without status, a price written in content, a customer name, logo or quote without an entry in `content/data/references.ts` with written permission, a missing alt text, a broken internal link.
- W1-12 Lighthouse 95+ on mobile for the main pages; WCAG 2.2 AA checks (axe) pass; Arabic pages mirror correctly.

### W2 Trial

- W2-01 Trial signup: email, one-time code (6 digits, 10 minutes, 5 attempts), company details (name, country, base currency, fleet size, business lines, branches), plan intent, sample data choice, consent; Turnstile; one active trial per verified company email domain unless staff override; free-mail domains allowed with a manual review flag.
- W2-02 Provisioning through RentalOS `POST /v1/platform/signups` with `Idempotency-Key`; progress page; workspace ready in under 2 minutes (p95); failures retried by the worker for 30 minutes, then shown to staff with retry.
- W2-03 Handoff: the user is redirected to RentalOS with a single-use link (from RentalOS, 30-minute expiry) to set password and authenticator; the website never sees or stores a password; a lost link can be re-sent after a new email code.
- W2-04 Lifecycle from RentalOS platform webhooks (`platform.tenant.activated`, `platform.onboarding.completed`, `platform.trial.ending`, `platform.subscription.started`, `platform.tenant.closed`): signup status updated, CRM updated, lifecycle emails sent (welcome tips day 1, day 3, trial ending day 11, ended day 14) unless the person opted out.
- W2-05 Migration readiness check (W-AI-02): upload a CSV or Excel export or paste headers; only the header row is read in the browser and sent; AI proposes a mapping to RentalOS fields with confidence; result shown and optionally emailed; nothing stored beyond an anonymous count.
- W2-06 ROI calculator reproducing WE-W10 and WE-W11, labelled as an estimate with the visitor's own inputs.
- W2-07 `SITE_MODE` switch: `early_access` shows early-access CTAs; `trial` shows "Start free trial"; both keep "Book a demo".

### W3 Help and developers

- W3-01 Help centre: categories by RentalOS area, articles in en, fr, ar, search (PostgreSQL full-text, per locale), "was this helpful", related articles, contact path.
- W3-02 Help index feed (`/help/index.json`, signed list of articles with URL, title, locale, updated date and plain text) for RentalOS AI-15 to read; stable article slugs used by RentalOS in-app links.
- W3-03 Developer portal: overview, authentication (API keys, OAuth client credentials), webhooks (signing and verification with the SDK), idempotency, errors, pagination, rate limits, SDK, guides; API reference rendered from RentalOS's published OpenAPI file at build time, version selectable.
- W3-04 Changelog: entries in MDX tagged by area and release, RSS, linked from RentalOS "What's new".
- W3-05 Site assistant (W-AI-01): answers from published pages only, cites links, refuses and offers a demo or contact form when unsure; in en, fr, ar; transcripts kept 30 days; staff review with thumbs; passes its evaluation set.
- W3-06 Glossary with one page per term and structured data.

### W4 Growth

- W4-01 Case studies, only with signed permission recorded in `references.ts`; customer logos wall with the same rule.
- W4-02 Comparison pages: category comparisons first; named-competitor pages only with sources, a "last checked" date and legal sign-off recorded in the page frontmatter.
- W4-03 Partner programme page and application form (integration, reseller, referral) feeding the CRM.
- W4-04 Interactive product tour built from RentalOS screenshots with hotspots (no third-party tool), keyboard accessible.
- W4-05 Hindi (hi) locale with Noto Sans Devanagari.
- W4-06 Experiments: server-side A/B of headlines and CTAs without cookies (assignment by hashed anonymous id in Umami), ended with a recorded decision.

## Non-functional requirements

- Performance: LCP ≤ 2.0 s, INP ≤ 200 ms, CLS ≤ 0.05 at p75 on mobile (field data); marketing page JavaScript ≤ 150 KB gzip; pages served from the CDN cache.
- Availability: 99.9% monthly for public pages (static from CDN even when the API is down); forms queue and retry when the API is down.
- Accessibility: WCAG 2.2 AA.
- Languages: en, fr, ar at W1; hi at W4.
- Security and privacy: `SECURITY.md`.
- SEO: `SEO.md`.

## Success metrics once live

- Visitors, demo requests, early-access requests and trials by source, page and locale (Umami plus CRM).
- Trial funnel: started, email verified, workspace created, activated, onboarding finished, paid (paid comes from RentalOS).
- Assistant: answer rate, handover rate, thumbs up rate, evaluation score per release.
- Content: pages with stale status (status older than RentalOS's actual state), broken links (0).
