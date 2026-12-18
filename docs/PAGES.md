# RentalOS Website: Pages

Every page of the site: route, purpose, sections, where its content and data come from, calls to action (CTAs) and release. Copy briefs are in `CONTENT.md`; SEO rules in `SEO.md`; components in `DESIGN.md`. Build only what `TASKS.md` asks for at each step.

Shared rules for every page:

- Every route exists in every locale: English at `/…`, French at `/fr/…`, Arabic at `/ar/…` (right-to-left). Hindi `/hi/…` from W4. Slugs stay in English in every locale (stable links, simpler redirects).
- Every page has: title, description, canonical, `hreflang` for real translations only, Open Graph image, breadcrumb (except home), structured data where `SEO.md` says, and one primary CTA.
- Every feature mention shows a **status badge** (`available`, `pilot`, `in_development`, `planned`) and, where relevant, a **plan badge** (Starter, Growth, Enterprise, Add-on). Both come from data, never typed into copy.
- **CTAs follow `SITE_MODE`:** `early_access` gives "Request early access" (primary) and "Book a demo" (secondary); `trial` gives "Start free trial" (primary) and "Book a demo" (secondary). Enterprise and leasing pages always lead with "Book a demo".
- Every page works without JavaScript for reading (forms need JavaScript for the bot check, with a clear message).
- Every page has loading-free first paint (static), an error state for any client widget, and passes axe with no violations.
- The site assistant button is on every public page from W3, except legal pages and the signup flow.

## Page templates

| Template | Sections in order | Used by |
| --- | --- | --- |
| `LandingTemplate` | Hero (headline, subline, CTAs, product screenshot) · proof strip (facts only: "en/fr/ar", "unlimited users", "API on every plan"; customer logos only when real) · problem → answer pairs · area tiles · AI band · fair damage band · migration band · integrations strip · pricing teaser · FAQ · final CTA band | Home, segment pages, region pages |
| `AreaTemplate` | Hero · "what it covers" module cards (status + plan) · flow diagram (steps) · screenshots carousel · AI in this area · integrations used · related segments · FAQ · CTA | Product area pages |
| `ModuleTemplate` | Hero (module name, one-line purpose, status, plan) · key capabilities (4–8 cards) · how it works (numbered steps or state diagram from the module's statuses) · rules that protect you (from `MODULES.md` rules, in plain words) · AI in this module (links to AI pages) · screenshots · works with (other modules, integrations) · FAQ · CTA | 24 module pages |
| `AiFeatureTemplate` | Hero (what it does, status, plan) · "you stay in control" (approval, explain, log) · how it works (inputs → output → person decides) · where it appears in the product · how we measure it (the pass mark from RentalOS `AI.md`, stated as a target until measured) · data protection · FAQ · CTA | 16 AI feature pages |
| `IntegrationTemplate` | Logo (only if the brand's guidelines allow; otherwise name) · what syncs, direction, how · status · plan · setup steps (link to help article when available) · related integrations | Integration pages |
| `ArticleTemplate` | Title, author, date, reading time, table of contents, body, related, newsletter box, CTA | Blog, guides, help, changelog, glossary, developer guides |
| `LegalTemplate` | Title, effective date, version, table of contents, body, previous versions list | Legal and some trust pages |
| `FormTemplate` | Short value reminder, form, what happens next, privacy note | Demo, early access, contact, partners |

## 1. Marketing core (W1)

| Route | Purpose | Data and content | Primary CTA |
| --- | --- | --- | --- |
| `/` | Explain RentalOS in 5 seconds and route each visitor to their area | `content/{locale}/pages/home.mdx`, feature status, plan catalogue | Mode CTA |
| `/product` | The platform: one record per vehicle and customer, one ledger, AI with a person in control, open API, apps, global | `pages/product.mdx`, module list | Mode CTA |
| `/product/rental` | Rental operations end to end: quote → reservation → check-out → check-in → invoice → payment → ledger | M04–M08, M11, M12, M20, M21 | Mode CTA |
| `/product/leasing` | Quotes, credit, contracts, billing, maintenance packages, end of lease, IFRS 16 | M10, AI-10 | Book a demo |
| `/product/chauffeur` | Chauffeur as a rental extra (R1) and full chauffeur and transfers (R5): dispatch, driver app, flight tracking | M05 chauffeur extra, M09, AI-09 | Mode CTA |
| `/product/fleet-care` | Damage, maintenance, workshop, parts, purchasing, fines and fuel | M12–M16, M19 | Mode CTA |
| `/product/money` | Invoicing, payments and deposits, accounting and connectors, tax and e-invoicing | M20–M22, M03 | Mode CTA |
| `/product/planning-and-pricing` | Dynamic pricing, forecasting, fleet plan, vehicle sales and buy-back, reports | M05, M17, M23, AI-06–08, AI-10, AI-13 | Book a demo |
| `/product/connected-fleet` | Telematics without hardware, live map, geofences, digital key, predictive maintenance | M18, AI-03, AI-11 | Book a demo |
| `/product/modules` | Index of all 24 modules grouped by area, filter by status and plan | module data | — |
| `/product/modules/[slug]` | One page per module (24, slugs below) | `content/{locale}/modules/<slug>.mdx` + module data | Mode CTA |
| `/product/ai` | AI in every module; principles (people decide, same permissions, explain, log, measure, tenant data stays, works without AI) | `pages/ai.mdx`, AI feature data | Mode CTA |
| `/product/ai/[slug]` | One page per AI feature (16, slugs below) | `content/{locale}/ai/<slug>.mdx` + AI data | Mode CTA |
| `/product/apps` | Staff app, driver app, customer portal and app, agent portal, corporate booker portal | `pages/apps.mdx` | Mode CTA |
| `/product/fair-damage` | Headline story: guided photos, before/after, person confirms, thresholds, fairness rule, evidence pack, disputes | M12, AI-01, AI-02 | Book a demo |
| `/product/migration` | Switch in days: AI migration assistant, what we import, how undo works, assisted migration on Growth and Enterprise; link to readiness check (W2) | AI-14, M24 | Book a demo |
| `/product/roadmap` | Releases R1–R6 with what is available now and what is next; updated from `feature-status.ts`; no dates unless Samarth sets them | feature status | Request early access |

**Module slugs (24):** `organisation` (M01), `users-and-roles` (M02), `settings-and-tax` (M03), `customers` (M04), `rates-and-pricing` (M05), `reservations` (M06), `agreements` (M07), `agents-and-commissions` (M08), `chauffeur` (M09), `leasing` (M10), `fleet` (M11), `damage-and-inspections` (M12), `maintenance` (M13), `workshop` (M14), `inventory` (M15), `purchasing` (M16), `vehicle-sales-and-buy-back` (M17), `telematics` (M18), `fines-tolls-and-fuel` (M19), `invoicing` (M20), `payments-and-deposits` (M21), `accounting` (M22), `planning-and-analytics` (M23), `integrations-and-api` (M24).

**AI feature slugs (16):** `assistant` (AI-00), `damage-detection` (AI-01), `repair-estimates` (AI-02), `predictive-maintenance` (AI-03), `document-reading` (AI-04), `booking-intake` (AI-05), `demand-forecasting` (AI-06), `dynamic-pricing` (AI-07), `fleet-optimiser` (AI-08), `dispatch-optimiser` (AI-09), `residual-values` (AI-10), `risk-and-fraud` (AI-11), `matching-and-reconciliation` (AI-12), `narrative-reports` (AI-13), `migration-assistant` (AI-14), `help-and-training` (AI-15).

## 2. Solutions (W1)

| Route | Audience | Emphasis |
| --- | --- | --- |
| `/solutions/independent-rental` | 20–2,000 vehicles, 1–30 branches | Reservations, counter speed, damage, channels, pricing, price per vehicle |
| `/solutions/franchisees` | Franchisees of global brands | Multi-branch, channels, brand system interfaces (status `planned` until built), reporting |
| `/solutions/leasing-companies` | Operating lease, long-term rental, subscription | Quotes, credit, billing, IFRS 16, end of lease |
| `/solutions/chauffeur-and-transfers` | Chauffeur and transfer companies | Dispatch, driver app, flight tracking, corporate billing |
| `/solutions/corporate-fleets` | Corporate and government fleets | Maintenance, fuel, assignments, tracking, cost control |
| `/solutions/mixed-operators` | Operators running several lines (main target) | One vehicle moving from rental to lease to chauffeur job with its profit following it |

| Route | Region | Emphasis | Release |
| --- | --- | --- | --- |
| `/regions/middle-east` | UAE, Saudi Arabia, Qatar, Oman | Arabic right-to-left, VAT, ZATCA and UAE e-invoicing adapters (status per country), local gateways, WhatsApp | W1 |
| `/regions/africa-and-islands` | Mauritius, South Africa, Kenya | French, MRA e-invoicing, Peach Payments and MIPS, island operations, WhatsApp | W1 |
| `/regions/india` | India | GST and IRP e-invoicing, Razorpay, Tally and Zoho Books, INR | W1 |
| `/regions/europe` | EU and UK | GDPR, Peppol, Stripe, Xero | Hidden until Samarth opens the region |
| `/regions/united-states` | US | Sales tax, QuickBooks, Stripe | Hidden until Samarth opens the region |

## 3. Pricing and calculators

| Route | Content | Release |
| --- | --- | --- |
| `/pricing` | Plan cards (Starter, Growth, Enterprise), monthly/yearly toggle, calculator (vehicles, plan, add-ons with their quantities), "what's included" from the plan catalogue, add-ons, full comparison table (every feature key, plan, status), what's never charged (users, branches, API), onboarding and migration fees, approximate local currency selector, FAQ, Enterprise "Contact sales". When `PRICING_PUBLISHED=false`: plan cards without numbers and a "Talk to us about pricing" form | W1 |
| `/roi-calculator` | Inputs: check-outs and check-ins per month, current minutes for each, staff cost per hour, damage cases per month and current recovery rate (optional). Output: hours and cost per month at RentalOS targets, labelled as estimates and targets. Email the result (consent) | W2 |

## 4. Integrations (W1)

| Route | Content |
| --- | --- |
| `/integrations` | Directory from `content/data/integrations.ts`: filter by category (booking channels, OTAs and brokers, accounting, payments, telematics, messaging, identity, e-signature, e-invoicing, flight data, maps, iPaaS), region and status; search |
| `/integrations/[slug]` | One page per integration (list below) |

**Integrations at launch (status from data):** `rentalos-booking-engine`, `ota-xml`, `cartrawler`, `xero`, `quickbooks-online`, `zoho-books`, `tally-prime`, `sage`, `sap-business-one`, `journal-export`, `razorpay`, `stripe`, `adyen`, `checkout-com`, `peach-payments`, `mips`, `network-international`, `paytabs`, `whatsapp`, `email`, `sms`, `smartcar`, `high-mobility`, `invers`, `teltonika`, `geotab`, `samsara`, `onfido`, `veriff`, `sumsub`, `idfy`, `docusign`, `scrive`, `india-irp`, `saudi-zatca`, `uae-fta`, `mauritius-mra`, `peppol`, `aerodatabox`, `flightaware`, `azure-maps`, `zapier`, `make`, `power-automate`. A partner's logo is shown only when its brand guidelines allow it (field `logoAllowed` in the data).

## 5. Company, trust and legal (W1)

| Route | Content |
| --- | --- |
| `/about` | Why RentalOS exists, who builds it, where (company registered in India, selling worldwide), values |
| `/contact` | Contact form (sales, support, partnerships, press, other), email addresses, WhatsApp link when available |
| `/contact-sales` | Form for Enterprise and multi-company buyers |
| `/careers` | Open roles from `content/data/jobs.ts` or "no open roles" |
| `/press` | Press kit (logo files, product screenshots, boilerplate), press contact |
| `/partners` | Partner types and the application form (form from W4; page from W1 with contact link) |
| `/trust` | Overview linking to everything below plus the status page |
| `/trust/security` | Hosting (Azure), encryption, tenant isolation (row-level security), access control, MFA, audit log, penetration tests (only when done), incident response, vulnerability disclosure |
| `/trust/privacy` | Processor role, data subject rights, retention, DPA, how prospects' data on this website is used |
| `/trust/ai-principles` | The seven AI principles from RentalOS `AI.md` §1, fair damage rules, opt-outs, model provider and region |
| `/trust/sub-processors` | Table from `content/data/sub-processors.ts` (name, purpose, location, since); change log; subscribe to changes (newsletter topic) |
| `/trust/data-residency` | Region groups (EU, Middle East, India, Africa) and which are open (from data) |
| `/trust/compliance` | Laws supported per tenant (GDPR, UK GDPR, DPDP, Mauritius DPA, UAE and Saudi PDPL, POPIA), PCI DSS SAQ A scope via hosted fields; certifications only when achieved |
| `/legal/terms`, `/legal/privacy`, `/legal/cookies`, `/legal/dpa`, `/legal/acceptable-use`, `/legal/sla` | Lawyer-provided MDX, versioned with effective dates; previous versions kept at `/legal/<doc>/<version>` |
| `/.well-known/security.txt` | Contact, policy link, expiry |

## 6. Conversion flows

| Route | Steps | Release |
| --- | --- | --- |
| `/demo` | 1 Who you are (name, work email, company, country, phone optional) · 2 Your business (fleet size band, business lines, current system, timeline) · 3 Pick a slot (scheduler, in the visitor's time zone) · confirmation page `/demo/booked` with calendar file and what to prepare | W1 |
| `/early-access` | One-step form (name, work email, company, country, fleet size band, business lines, current system, consent) · confirmation `/early-access/thanks` | W1 |
| `/signup` | 1 Work email + Turnstile → code sent · 2 `/signup/verify` enter code · 3 `/signup/company` company name, country (sets base currency and suggested tax template), fleet size, business lines, first branch name and time zone (optional), plan intent, sample data yes/no, terms acceptance · 4 `/signup/creating` progress (polls status) · 5 redirect to RentalOS handoff link · `/signup/resume` to get a new handoff link after a new code | W2 |
| `/migration/check` | Choose current system (list + other), upload CSV/Excel or paste headers (parsed in the browser), see mapping with confidence and gaps, email me this result (optional, consent), CTA to demo or trial | W2 |
| `/newsletter/confirm`, `/newsletter/unsubscribe`, `/preferences` | Double opt-in confirmation, one-click unsubscribe (also `List-Unsubscribe` header), topic preferences by signed link | W1 |

## 7. Resources

| Route | Content | Release |
| --- | --- | --- |
| `/blog`, `/blog/[slug]`, `/blog/category/[category]`, `/blog/author/[author]`, `/rss.xml` | Articles in MDX; categories: operations, pricing and planning, damage, leasing, chauffeur, finance, technology, company | W1 |
| `/guides`, `/guides/[slug]` | Long-form guides (for example "Choosing car rental software", "IFRS 16 for car lessors", "Fair damage handling", "Moving off your old rental system") | W3 |
| `/glossary`, `/glossary/[term]` | Terms: ACRISS, excess, deposit pre-authorisation, one-way fee, turnaround, overbooking, no-show, buy-back, de-fleet, residual value, utilisation, RevPAC, length of rental, IFRS 16, operating lease, finance lease, three-way match, dunning, geofence, immobiliser, and more | W3 |
| `/changelog`, `/changelog/[slug]`, `/changelog/rss.xml` | Product updates by area and release | W3 |
| `/customers`, `/customers/[slug]` | Case studies; hidden from navigation until at least one is approved | W4 |
| `/compare`, `/compare/[slug]` | Category comparisons ("all-in-one vs separate rental, leasing and chauffeur tools"); named comparisons only after legal sign-off | W4 |
| `/tour` | Interactive product tour | W4 |

## 8. Help centre (W3)

| Route | Content |
| --- | --- |
| `/help` | Search box, categories (Getting started, Organisation and users, Customers, Fleet, Rates, Reservations, Counter and agreements, Damage, Workshop and parts, Money, Agents and channels, Leasing, Chauffeur, Connected fleet, Reports, Integrations and API, AI features, Account and billing, Security), popular articles |
| `/help/[category]` | Articles in the category |
| `/help/[category]/[article]` | Article with steps, screenshots, related, "was this helpful", contact path; stable slug; `appPath` frontmatter linking the RentalOS screen it explains |
| `/help/search?q=` | Results from the API (PostgreSQL full-text per locale), with a client fallback to the static index if the API is down |
| `/help/index.json` | Signed feed for RentalOS AI-15 (W3-02) |

## 9. Developers (W3)

| Route | Content |
| --- | --- |
| `/developers` | What the API covers (every screen uses it), quick start, links |
| `/developers/authentication` | API keys (scoped, shown once), OAuth 2.0 client credentials, token lifetime |
| `/developers/webhooks` | Event list (from RentalOS `EVENTS` catalogue in its OpenAPI extension), signing, timestamp, retries for 72 hours, replay, verification with `@rentalos/sdk-js` `verifyWebhookSignature` |
| `/developers/conventions` | Idempotency keys, problem details errors with stable codes, cursor pagination, ETags, rate limits and `Retry-After`, versioning policy (12 months) |
| `/developers/sdks` | TypeScript SDK; Postman collection (when RentalOS publishes it) |
| `/developers/api` and `/developers/api/[tag]` | API reference rendered from RentalOS `openapi.yaml` (fetched at build from `RENTALOS_OPENAPI_URL`, committed snapshot as fallback); version selector |
| `/developers/guides/[slug]` | For example "Connect a booking site with the channel API", "Receive reservations by webhook", "Push journals to your accounting system" |

## 10. System and staff

| Route | Content | Release |
| --- | --- | --- |
| `/404`, `/500`, `/maintenance` | Helpful, translated, with search and main links | W0 |
| `/sitemap.xml` (index) and per-locale sitemaps, `/robots.txt`, `/llms.txt` | Generated (see `SEO.md`) | W0 |
| `/sign-in` | Redirects to `RENTALOS_APP_URL/sign-in` | W1 |
| `/console` (noindex, Entra ID) | Dashboard: leads today and this week by source, demos booked, signups by status, assistant handovers | W0 shell, W1 data |
| `/console/leads`, `/console/leads/[id]` | List with filters and saved views; detail with timeline (forms, pages viewed if the visitor consented, calculator inputs, assistant summary), CRM link, export | W1 |
| `/console/demos` | Booked, rescheduled, cancelled, no-show | W1 |
| `/console/signups`, `/console/signups/[id]` | Status machine, RentalOS tenant id, errors, retry provisioning, allow duplicate domain, resend handoff | W2 |
| `/console/assistant` | Conversations (30 days), thumbs, handovers; mark answers wrong to add to the evaluation set | W3 |
| `/console/audit` | Staff actions | W0 |
