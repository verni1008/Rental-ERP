# RentalOS Website: Content

Voice, claims rules, the feature status data, and a copy brief for every module, AI feature, segment and region. The product facts come from the RentalOS brief (`MODULES.md`, `AI.md`, `PRD.md`, `idea.md` of RentalOS, 4 to 17 December 2026). When RentalOS changes, this file and `content/data/*.ts` change with it.

## 1. Voice

- **Plain, specific, calm.** Short sentences. Say what the product does, for whom, and what it saves. No "revolutionary", "seamless", "cutting-edge", "next-gen", "unlock", "empower", "best-in-class".
- **Operator language.** Counter, check-out, check-in, excess, deposit, car group, utilisation, de-fleet, buy-back. Explain a term the first time on a page or link it to the glossary.
- **People decide, AI prepares.** Every AI sentence makes clear that a person approves anything that changes money, a bill, a vehicle's status or a legal document.
- **Numbers carry their kind.** A target says "target" ("check-out in under 4 minutes is our design target"). An estimate says "estimate". A measured result names who measured it and when. Never mix them.
- **Same tone in every language.** French: vouvoiement, sober. Arabic: Modern Standard Arabic, right-to-left, Western Arabic numerals in prices and tables (matching RentalOS `@rentalos/i18n` formatting); a native reviewer signs off each page.

## 2. Claims rules (enforced by `pnpm content:check` in CI)

1. **Feature status.** A feature is named in copy only through `<Feature id="…"/>` (or a module or AI component). That component renders the name, a status badge and, where relevant, a plan badge from data. Writing "available", "live" or "now" next to a feature in plain text fails the check.
2. **Prices.** No currency amounts in MDX. Prices render only through `<Price …/>` and calculator components that read the plan catalogue. Example amounts in guides use `<ExampleAmount>` and are marked "example".
3. **Customers and partners.** A customer name, logo, quote or case study needs an entry in `content/data/references.ts` with `permission: { grantedBy, date, scope, evidenceRef }`. Partner logos need `logoAllowed: true` in `integrations.ts`.
4. **Numbers about RentalOS.** Allowed: facts from configuration (languages, number of modules, number of integrations by status). Not allowed until measured: customers, vehicles managed, bookings processed, uptime percentages (except SLA targets labelled as such), time or money saved (except the ROI calculator using the visitor's inputs and labelled targets).
5. **Certifications and compliance.** "ISO 27001", "SOC 2", "PCI DSS compliant" and similar are banned words unless `content/data/certifications.ts` lists them with a certificate reference. Allowed: "designed to keep you in PCI DSS SAQ A scope by using gateway hosted fields".
6. **Competitors.** Named only in research-backed comparison pages with `sources`, `lastChecked` and `legalApproval` in frontmatter (W4). Elsewhere say "older rental systems" or "separate leasing suites".
7. **AI.** Never "fully automatic", "no human needed", "guaranteed accuracy". Pass marks from RentalOS `AI.md` are shown as targets until RentalOS publishes measured results.
8. **Dates.** No release dates for planned features unless set in `feature-status.ts` by Samarth.
9. **Accessibility.** Every image has alt text (decorative images have `alt=""` and `decorative: true`); every video has captions.

## 3. Feature status data

`content/data/feature-status.ts` is the single source. Shape (TypeBox schema in `packages/content`):

```ts
{ id: 'M07' | 'AI-01' | 'chauffeur_extra' | …,
  kind: 'module' | 'ai' | 'capability' | 'app' | 'integration',
  release: 'R1' | 'R2' | 'R3' | 'R4' | 'R5' | 'R6' | 'later',
  status: 'available' | 'pilot' | 'in_development' | 'planned',
  featureKey?: FeatureKey,          // RentalOS FEATURES key, links the plan badge
  note?: LocalisedText,             // short qualifier, e.g. "basic export in R1, full ledger in R3"
  updatedAt: 'YYYY-MM-DD' }
```

Meaning: `available` = generally available to paying customers in production; `pilot` = used by a pilot customer in production; `in_development` = part of the release being built now; `planned` = in a later release.

**Initial values (17 December 2026).** RentalOS R0 is complete and R1 is being built (customers and vehicles done; reservations, agreements, money and first AI next). Nothing is in production yet, so nothing is `available` or `pilot`.

| Id | Release | Status | Note |
| --- | --- | --- | --- |
| M01 Organisation, M02 Users and roles, M03 Settings and tax | R1 | in_development | Built; ships with R1 |
| M04 Customers, M11 Fleet | R1 | in_development | |
| M05 Rates and pricing | R1 / R3 | in_development | Rates in R1; dynamic pricing in R3 |
| M06 Reservations, M07 Agreements, M20 Invoicing, M21 Payments | R1 | in_development | |
| M22 Accounting | R1 / R3 | in_development | Ledger, export and Xero in R1; full accounting and other connectors in R3 |
| M23 Planning and analytics | R1 / R3 | in_development | Dashboards in R1; planning report and report builder in R3 |
| M24 Integrations and API | R1 | in_development | Public API, webhooks, booking engine connector |
| Chauffeur as a rental extra | R1 | in_development | |
| Staff app | R1 | in_development | |
| M12 Damage and inspections | R1 / R2 | in_development | Guided photos at check-out and check-in in R1; damage register, AI comparison, claims in R2 |
| M13, M14, M15, M16, M19 | R2 | planned | |
| M08 Agents, M17 Vehicle sales and buy-back | R3 | planned | |
| M10 Leasing | R4 | planned | |
| M09 Chauffeur and transfers, driver app | R5 | planned | |
| M18 Telematics, customer app | R6 | planned | |
| AI-00 Assistant | R1 / R3 | in_development | Read-only answers in R1; actions with confirmation in R3 |
| AI-04 Document reading, AI-14 Migration assistant | R1 | in_development | |
| AI-01, AI-02 | R2 | planned | |
| AI-03 | R2 / R6 | planned | Rules in R2; telematics-based in R6 |
| AI-12 | R2 / R3 | planned | Fines and bills in R2; bank in R3 |
| AI-05, AI-06, AI-07, AI-08, AI-10, AI-13, AI-15 | R3 | planned | |
| AI-11 | R3 / R6 | planned | Reservation risk in R3; telematics and fuel anomalies in R6 |
| AI-09 | R5 | planned | |
| Customer portal | R1 / R4 | planned | To confirm with RentalOS TASKS |

The developer keeps this table and the data file in step with the RentalOS `TASKS.md` and `MEMORY.md`, which Samarth shares or summarises. A CI job warns when `updatedAt` is older than 30 days.

## 4. Messaging pillars

| Pillar | Message | Proof on the site |
| --- | --- | --- |
| One system | Rental, leasing, chauffeur and fleet in one product: one vehicle record, one customer record, one ledger | Mixed-operators page, vehicle 360 screenshot, module map |
| AI with a person in control | AI in every module drafts, reads, explains and forecasts; people approve anything that moves money or changes a bill | AI principles, confirmation card screenshot, "Why?" explanations |
| Fair damage | Evidence, not maximum charging: guided photos, before/after comparison, thresholds, customer sees the same evidence | Fair damage page, evidence pack sample (synthetic data) |
| Switch in days | AI migration assistant with preview and undo; readiness check on the website | Migration page, readiness check |
| Open | Every screen runs on the public API; webhooks, SDK and API reference public and free | Developer portal |
| Fair pricing | Per vehicle, unlimited users and branches, API included | Pricing page |
| Global | Multi-company, multi-currency, en/fr/ar, local tax and gateways, WhatsApp | Region pages |

## 5. Home page draft (English; fr and ar are translations reviewed by native speakers)

- **Headline:** Run your whole rental, leasing and chauffeur business in one system.
- **Subline:** RentalOS is the back office for car rental, leasing, chauffeur and fleet operators, with AI in every module and a person in control of every decision.
- **Proof strip (facts):** Unlimited users · API on every plan · English, French and Arabic · One vehicle record from order to sale.
- **Problem → answer pairs:** three systems glued with spreadsheets → one record and one ledger; long check-outs on old screens → one guided check-out (design target under 4 minutes); damage disputes → evidence the customer sees too; months to switch → AI migration with preview and undo.
- **Area tiles:** Rental · Leasing · Chauffeur · Fleet care · Money · Planning and pricing · Connected fleet, each with status summary.
- **Final CTA band:** "See RentalOS with your own fleet in mind." + mode CTAs.

## 6. Module copy briefs

Each module page uses `ModuleTemplate`. For each module: the headline idea, the capabilities to show (4–8 cards), the rules to turn into "protects you" points, and the AI to link. Keep each page 400–800 words.

| Module | Headline idea | Capabilities to show | "Protects you" points | AI links |
| --- | --- | --- | --- | --- |
| M01 Organisation | Model your real business: several companies, many branches | Companies with own tax numbers and currencies; branch types (airport, city, delivery zone, workshop, yard); opening hours and holidays; after-hours and one-way fees; regions; inter-company invoices | A car owned by one company and rented by another creates the inter-company invoice automatically | — |
| M02 Users and roles | Unlimited users, each seeing only what they should | 13 built-in roles and custom roles; permissions by module and action; scope by company, region or branch; approvals by amount or action with delegation; authenticator app required for money roles; SSO on Enterprise; device pairing for the staff app | Approvals for discounts, write-offs, credit notes, purchase orders, vehicle sales and AI actions that move money; audit of every change | — |
| M03 Settings and tax | Your numbering, taxes and currencies, done once | Gapless number series per company; tax engine (inclusive, exclusive, compound, exempt); tax rules by product, customer and place of supply; daily exchange rates; payment terms; custom fields everywhere; document templates per language | E-invoicing adapters per country plug into the same tax engine | — |
| M04 Customers | One customer record across rental, leasing and chauffeur | Drivers with licence checks; identity documents encrypted; corporate accounts with credit limits, cost centres and bookers; customer 360 timeline; duplicate detection and merge; blacklist with expiry; consents | Age and licence rules per car group; licence valid for the whole rental; blacklist checked at booking and counter; identity numbers masked and every reveal audited | AI-04, AI-11 |
| M05 Rates and pricing | Every price for every channel, explained step by step | Car groups with ACRISS codes; rate plans by channel and customer type; length bands; seasons; extras including a chauffeur; protections with excess; fees; promotions; price simulator; dynamic rules (R3) | Every price stores the steps that produced it; floors and ceilings; rate parity option; changes pushed to all channels | AI-06, AI-07 |
| M06 Reservations | Bookings from every channel, never a double booking | Counter, phone, email, WhatsApp, booking engine, OTAs, agents, corporate portal and API; live price; 15-minute holds; planning board with drag and drop; arrivals and returns lists; cancellation and no-show policies | Double bookings stopped by the database itself, tested with 50 parallel bookings for the last car; modifications keep the original price unless the customer accepts a new one | AI-05, AI-08, AI-11 |
| M07 Agreements | A counter process built for speed: check-out and check-in | One guided check-out (design target under 4 minutes): find booking, scan licence, confirm car and extras, deposit, guided photos, signature, agreement by email or WhatsApp; check-in with photo comparison and automatic extra charges (design target under 3 minutes); exchanges; extensions; self-service per branch | Late-return grace; fuel and mileage policies applied the same way every time; a closed agreement changes only through an amendment with a credit or debit note | AI-01, AI-04 |
| M08 Agents and commissions | Everyone who sells for you, paid correctly | Brokers, OTAs, travel agents, hotel desks, referral partners; percentage, fixed, net-rate and tiered commissions; monthly statements; voucher reconciliation; agent portal | Commission earned when the agreement closes and reversed on cancellation or credit note | AI-04, AI-12 |
| M09 Chauffeur | Chauffeur, transfers and hourly hire on the same fleet | Zone, distance, time and hourly pricing; dispatch board with map; driver app with offline mode; flight tracking moves pick-up times; driver earnings statements; corporate monthly billing | Driver hours and rest rules checked on every assignment; masked passenger numbers | AI-05, AI-09 |
| M10 Leasing | Operating lease, finance lease, subscription and lease-to-own | Quote builder with live rate and options comparison; credit applications; contracts and billing schedules; service packages; replacement vehicles; excess km; early termination; end-of-lease inspection; lessee portal | Rates calculated by tested formulas; residuals always confirmed by a person; IFRS 16 lessor accounting for finance and operating leases | AI-04, AI-10 |
| M11 Fleet | One record for every vehicle from order to sale | Vehicle 360 timeline; statuses driven by real events; documents with expiry alerts at 30, 14 and 3 days; costs and profitability per vehicle; transfers between branches; key log; equipment; CSV import with VIN decoding | Expired registration or insurance blocks check-out; status changes only through allowed steps, overrides need a reason | AI-04 |
| M12 Damage and inspections | Fair, evidence-based damage handling | Guided photo capture with quality checks; before/after comparison; car diagram; damage register; thresholds per damage type and size; price list or workshop estimate; evidence pack and dispute link for the customer; claims to customers, third parties and insurers | Charges capped by the excess; no clear before photo means no charge without a manager's approval and reason; AI findings never charged without staff confirmation | AI-01, AI-02 |
| M13 Maintenance | Service on time, planned around demand | Service plans by make and model; due list from odometer and dates; walk-round checklists; tyres and EV battery health; recalls and warranty | Vehicles blocked from bookings that would overrun a service beyond tolerance; warranty and recall checked before paying for repairs | AI-03 |
| M14 Workshop | Run your own workshop and manage outside garages | Work orders from plans, inspections, damage and driver reports; workshop board; technician clock-on in the staff app; parts issued from stock; bays and capacity; external repair orders and quotes; quality check | Estimates over a limit need approval; costs posted to the vehicle and the ledger; recoverable costs linked to claims or warranty | AI-02, AI-03 |
| M15 Inventory | Parts and tyres where you need them | Stores per branch; bins; movements; reorder rules; serialised tyres and batteries; stock counts | Weighted average cost; count variances need approval | — |
| M16 Purchasing | Buy parts, services and vehicles with control | Vendors; purchase requests and orders; receipts; vendor bills; vehicle orders with buy-back terms; vendor rating | Three-way match with tolerance; vendor bank detail changes need a second person | AI-04, AI-12 |
| M17 Vehicle sales and buy-back | The best return when a vehicle leaves the fleet | Buy-back tracker with km and date alerts; keep, return or sell comparison; listings, offers and sale invoices; sale with buy-back option; sales commissions | Alerts before buy-back limits; gain or loss on disposal posted to the ledger | AI-10 |
| M18 Telematics | Connected cars without installing boxes | OEM data through aggregators; Teltonika and other trackers; live map; trips; geofences; alerts; automatic odometer, fuel and location; digital key | Remote immobilise only for overdue or stolen cars, with two people approving and never while moving; location visible only to roles that need it | AI-03, AI-11 |
| M19 Fines, tolls and fuel | No more hours per traffic fine | Fines and tolls matched to the agreement by plate and time; driver nomination letters or recharge with admin fee; fuel card matching; fuel logs | Anomalies flagged (litres above tank size, wrong fuel, odd locations) for a person to check | AI-04, AI-11, AI-12 |
| M20 Invoicing | Invoices that are right the first time and stay right | Invoices from agreements, leases, trips, damage, fines and sales; credit and debit notes; consolidated corporate invoices; dunning by email and WhatsApp; e-invoicing per country | Issued invoices are immutable; corrections only by credit or debit note | AI-12 |
| M21 Payments and deposits | Deposits and payments without card data risk | Card pre-authorisation deposits captured or released at check-in; payment links; stored cards with consent; cash and terminal recording with till reconciliation; bank statement matching; gateways per company | Hosted payment fields only (we never see card numbers); refunds and captures above limits need approval | AI-12 |
| M22 Accounting | Full books inside RentalOS, or clean journals to yours | Double-entry ledger with posting rules; chart of accounts templates per country; periods and close; vehicle depreciation; multi-currency; financial statements; sync to Xero, QuickBooks Online, Zoho Books, Tally, Sage, SAP Business One | Every financial event posts a balanced journal; closed periods are locked | AI-12 |
| M23 Planning and analytics | Turn your data into decisions | Today, utilisation and revenue dashboards; best-selling vehicles; 26-week planning report with recommended actions; fleet plan; report builder and scheduled reports; questions in plain language | Every assistant answer links to the numbers behind it | AI-00, AI-06, AI-08, AI-13 |
| M24 Integrations and API | Connect anything, on every plan | Public REST API (the same one our screens use); webhooks with signatures and replay; API keys and OAuth; channel manager; connector catalogue; import and export centre; integration logs | Free on every plan; documented publicly | AI-14 |

## 7. AI feature copy briefs

Every AI page repeats: "You stay in control" (approve, edit or reject; every output explained; everything logged; turn it off any time) and "How we measure it" (target from RentalOS `AI.md` §3 and §5).

| AI | Headline idea | What it does (plain words) | Target to state |
| --- | --- | --- | --- |
| AI-00 Assistant | Ask your business a question, get the number and the link | Answers about utilisation, revenue, overdue cars and more with links to the records; explains the current screen; later drafts actions you approve on a confirmation card | 80% correct on a 200-question evaluation set; never more access than the user |
| AI-01 Damage detection | Compare before and after photos, a person decides | Checks photo quality while you take it; compares check-in with check-out photos; marks suspected new damage for staff to confirm | Recall of real new damage ≥ 90%, ≤ 1 false alarm per 3 inspections before release |
| AI-02 Repair estimates | A repair estimate in seconds, from your own prices | Proposes labour, parts and a cost range from confirmed damage, your price list and past work orders | Within ±20% of final cost for 70% of cases after three months of data |
| AI-03 Predictive maintenance | Service before it breaks, when cars are not needed | Rules from intervals and fault codes, then predictions from your history; tyre wear forecasts | — |
| AI-04 Document reading | Licences, IDs, registrations and bills read for you | Extracts fields with a confidence for each; low-confidence fields highlighted for a person | ≥ 97% field accuracy on clear documents |
| AI-05 Booking intake | Emails and WhatsApp messages turned into draft bookings | Classifies messages, extracts details, checks availability and price, drafts the reservation and the reply | A person sends replies and confirms bookings |
| AI-06 Demand forecasting | Know demand per branch and car group, 26 weeks ahead | Uses history, booking pace, seasons, holidays and events | Accuracy tracked per branch and group |
| AI-07 Dynamic pricing | Price recommendations you can understand | Recommends changes per car group, branch and dates with the expected effect; respects floors, ceilings and parity | Never below floor or above ceiling |
| AI-08 Fleet optimiser | Fewer transfers, better plans | Assigns cars to bookings overnight; recommends transfers, purchases and de-fleets as drafts | — |
| AI-09 Dispatch optimiser | The day's chauffeur plan, re-planned when flights move | Proposes driver and vehicle assignments respecting hours, languages and class | Dispatcher accepts or edits |
| AI-10 Residual values | When to keep, return or sell | Predicts market value at a future date and km; compares buy-back and sale | Always shown as a range and confirmed by a person |
| AI-11 Risk and fraud | Extra checks where they are needed, never a silent block | Scores no-show and fraud risk; flags fuel, mileage and bank-detail anomalies | A score never blocks a customer on its own; protected characteristics never used |
| AI-12 Matching and reconciliation | Matching done, people confirm in bulk | Matches bank lines, broker files, fines and bills with confidence | — |
| AI-13 Narrative reports | Your monthly report, written | What changed, why, with numbers and suggested actions; morning branch briefing | — |
| AI-14 Migration assistant | Switch in days, not months | Reads exports, proposes the mapping, finds errors and duplicates, previews and imports in a batch you can undo | Migration of a 400-car operator in under 5 working days (target) |
| AI-15 Help and training | Help that knows the screen you are on | Answers "how do I" from the help centre and your policies; guided tours; explains errors | — |

## 8. Segment and region briefs

| Page | Opening line | Sections |
| --- | --- | --- |
| Independent rental | Everything a rental company runs, from the first quote to the day the car is sold | Counter speed, no double bookings, fair damage, channels, pricing, per-vehicle pricing |
| Franchisees | Run your franchise on modern software and keep the brand's channels | Multi-branch, channel manager, reporting, migration |
| Leasing companies | Leasing operations and accounting without a finance-house price | Quotes, credit, billing, IFRS 16, end of lease, also rent and chauffeur on the same fleet |
| Chauffeur and transfers | Dispatch, drivers and corporate billing in one place | Dispatch board, driver app, flight tracking, chauffeur as a rental extra |
| Corporate fleets | Know what every vehicle costs and where it is | Maintenance, fuel, fines, assignments, telematics, cost control |
| Mixed operators | One vehicle, one customer, one ledger across every line | The car that moves from rental to lease to chauffeur job, with its profit following it |
| Middle East | Built for Arabic, VAT and WhatsApp from day one | Arabic right-to-left, VAT, e-invoicing adapters, regional gateways, data residency |
| Africa and islands | Made for island and African operators | French, MRA e-invoicing, Peach Payments and MIPS, WhatsApp, offline staff app |
| India | GST-ready rental and leasing software | GST and e-invoice (IRP), Razorpay, Tally and Zoho Books, INR, Hindi later |

## 9. Screenshots and media

- Screenshots come from RentalOS staging's demo tenant ("Demo Rentals", synthetic data only), captured by `pnpm screenshots` (Playwright) in en, fr, ar and light and dark at 1440 and 1024 widths. Names, plates and amounts are synthetic. Never use real tenant data.
- Until a screen exists in RentalOS, the page shows a labelled illustration ("Illustration: screen in development"), not a fake screenshot.
- Videos are short (under 60 s), captioned, hosted on our Blob/CDN, never auto-playing with sound.
- Photos of people: licensed stock only, never presented as customers or staff.
