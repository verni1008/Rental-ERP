# RentalOS Website: Research for Messaging and Pages

17 December 2026 · Companion to `idea.md`

This file takes what the RentalOS product research found (its `research.md`, 4 December 2026) and turns it into what the website must say and show. Facts with a source keep their link. Everything marked **hypothesis** is my inference and must be checked with real prospects, search data or analytics before it drives a big decision.

## 1. What buyers care about (from the product research)

| Buyer pain (evidence) | What the website must answer | Where |
| --- | --- | --- |
| One system per business line; mixed operators glue rental, leasing, chauffeur and fleet tools with spreadsheets (vendor feature lists; [coaxsoft on Odessa](https://coaxsoft.com/blog/best-fleet-lease-software)) | "One vehicle record, one customer record, one ledger" | Home hero, `/product`, `/solutions/mixed-operators` |
| Dated, clunky screens, many tabs per contract ([RentWorks reviews](https://www.capterra.com/p/93323/RentWorks/reviews/), [TSD reviews](https://www.capterra.com/p/92381/TSD-RENTAL/reviews/)) | Real screenshots of the one-screen check-out; target times stated as **targets** | `/product/rental`, `/product/modules/agreements` |
| Per-user and per-location fees, paid add-ons (TSD, HQ Rental reviews) | Per vehicle, unlimited users and branches, API included; published prices | `/pricing` |
| Slow or unreachable support (TSD support 2.0/5) | Help centre, assistant, status page, SLA on Growth and above | `/help`, `/trust`, `/pricing` |
| Cannot correct a closed contract (RentWorks) | Controlled amendments with credit notes and audit trail | `/product/modules/agreements`, `/product/money` |
| AI damage scanners charging for tiny marks ([Fortune: Hertz and UVeye](https://fortune.com/article/hertz-uveye-ai-inspections-airport-rental-car-returns/), [The Drive](https://www.thedrive.com/news/ai-rental-scanner-unfairly-charging-you-with-damage-theres-ai-for-that)) | Fair damage: guided photos, before/after comparison, a person confirms, thresholds, customer sees the same evidence | `/product/fair-damage`, `/trust/ai-principles` |
| Switching takes months; closed or paid integrations (Wheelsys has no public API docs, from project research) | AI migration assistant, migration readiness check, public API reference without signing up | `/product/migration`, `/developers` |
| Built for the US or Europe only (project research on Mauritius, South Africa, India) | Region pages, multi-currency, local tax and e-invoicing adapters, WhatsApp, Arabic right-to-left | `/regions/*` |
| Dynamic pricing sold as a separate product (WeYield) | Pricing and planning built in, explainable steps | `/product/planning-and-pricing` |

## 2. Competitor website patterns (from the sources in the product research)

| Pattern | Seen at | What we do |
| --- | --- | --- |
| Published monthly prices | HQ Rental (US$120 / 175 / 250 a month, Capterra and [Guideflow](https://www.guideflow.com/blog/car-rental-software)), [Limo Anywhere](https://limoanywhere.com/pricing) (US$99 / 249 / 549 plus per-trip fees), RentSyst (from about €55) | Publish ours with a calculator. Show what is included and what is not, with no per-trip or per-user surprises |
| No published price, "contact us" | Wheelsys, TSD, leasing suites | We use "Contact sales" only for Enterprise |
| Website widget or website builder as a feature | HQ Rental, RentSyst | Point to our booking engine as the direct-booking channel (integration page), not a widget we build here |
| Paid add-ons listed separately | HQ Rental (payments, ID checks, insurance), Limo Anywhere (passenger app) | Plan comparison table lists every feature with plan and add-on, from the RentalOS catalogue |
| Big customer counts ("800+ companies, 76 countries", Wheelsys vendor claim) | Wheelsys | We have none yet. We show the early-access programme and pilot story, never invented numbers |

## 3. Buyer journey (hypothesis)

- Small operators (under 100 vehicles) decide in one to three visits, mostly on price, ease of use and "can I try it". They self-serve if a trial exists. **Hypothesis:** the trial converts better than demo for this group.
- Mid-size and mixed operators (100–2,000 vehicles) involve the owner, operations and finance; they want a demo, migration plan, references and security answers. **Hypothesis:** the trust centre and migration page shorten the sales cycle.
- Leasing companies compare against finance-first suites; they look for IFRS 16, quotes and credit workflow. **Hypothesis:** they need a dedicated leasing page and guide content on IFRS 16 for lessors.
- Many buyers in the Middle East and Africa use WhatsApp for first contact. **Hypothesis:** a WhatsApp contact link on contact and demo pages lifts responses. Add it when a WhatsApp Business number exists.

## 4. Search themes (hypotheses, validate with a keyword tool before writing many articles)

| Theme | Example queries | Page type |
| --- | --- | --- |
| Category | car rental software, car rental management system, fleet rental software, car leasing software, chauffeur dispatch software | Product and solution pages |
| Region + category | car rental software UAE, car rental software India, rental software Mauritius, location de voitures logiciel | Region pages (en, fr, ar) |
| Problem | rental damage disputes, how to price rental cars, rental fleet utilisation, buy-back car rental | Guides and blog |
| Accounting | IFRS 16 lessor accounting, depreciation of rental fleet, VAT on car rental | Guides |
| Glossary | ACRISS code, excess, one-way fee, buy-back, de-fleet, no-show fee | Glossary |
| Switching | Wheelsys alternative, HQ Rental alternative (named competitors only after legal review, W4) | Compare pages |

## 5. Regulation and consent notes for the website

- Forms collect personal data of prospects: the lawful basis is consent or legitimate interest depending on country. The privacy notice must say which, per form (lawyer to confirm). See `SECURITY.md`.
- Marketing emails need opt-in in the EU, UK, and under India DPDP and UAE PDPL in practice. We use double opt-in everywhere for simplicity.
- Cookie consent: we avoid it by using cookieless analytics and no third-party trackers. The bot check (Turnstile) and the scheduler embed are listed in the cookie policy.
- Accessibility: WCAG 2.2 AA (same as RentalOS). The EU Accessibility Act applies to some e-commerce services from June 2025. Meeting WCAG 2.2 AA keeps us safe whatever the reading.

## 6. Sources

The sources are those of the RentalOS product research (`research.md` §6 in the RentalOS brief): Capterra reviews of HQ Rental, RentWorks, TSD and NetSol Ascent; Guideflow's 2026 comparison; coaxsoft; G2 on Odessa; Limo Anywhere pricing; The Drive, Fortune and Auto Rental News on damage scanners and connected-car data.
