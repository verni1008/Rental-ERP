# RentalOS Website: Idea

17 December 2026 · Working name "RentalOS" · Owner: Samarth

## 1. One-line summary

The RentalOS website is where a car rental, leasing, chauffeur or fleet operator finds RentalOS, understands every part of it, works out what it costs, talks to us or starts a trial, gets a working RentalOS workspace in minutes, and later comes back for help and API documentation.

## 2. Why it is its own product

- RentalOS (the back office) is for operators' staff after they are customers. The website is for **people who are not customers yet** (owners, managers, finance, IT, partners), and for customers looking for help and docs.
- It has different users, release cycle, performance needs (public, indexed, fast on mobile) and risks (public forms, bots, spam, privacy consent).
- It must be built in parallel by another developer without slowing RentalOS down, so it gets its own repository, its own brief and a narrow API contract with RentalOS.

## 3. The end-to-end journey it must support

| Step | What the visitor does | Where | What the website does |
| --- | --- | --- | --- |
| 1 Discover | Finds us from search, a referral, a partner, LinkedIn, an event | Home, blog, guides, glossary, solutions, region pages | Fast pages in en, fr, ar; clear one-system message; honest feature status |
| 2 Understand | Reads what RentalOS does for their kind of business | Product pages per area, 24 module pages, 16 AI feature pages, apps, fair damage, migration | Copy from `CONTENT.md`, real screenshots from RentalOS, plan and status badges on every feature |
| 3 Trust | Checks security, privacy, AI rules, data location, integrations, API | Trust centre, integrations directory, developer portal | Published sub-processors, DPA, AI principles, live API reference |
| 4 Evaluate cost | Works out the monthly price for their fleet and add-ons; estimates time saved | Pricing, calculator, ROI calculator | Prices from RentalOS; pure calculation functions with worked examples |
| 5 Check switching | Sees what moving from their current system involves | Migration page, migration readiness check | AI maps their export's column headers to RentalOS fields (headers only, nothing stored) |
| 6 Talk to us | Books a demo, asks sales, asks the site assistant | Demo, contact sales, assistant | Lead stored, sent to CRM, demo slot booked, AI lead summary for the salesperson |
| 7 Try | Starts a trial (when `SITE_MODE=trial`) or requests early access (until then) | Signup, early access | Email code, company details, plan intent; RentalOS creates the workspace; single-use handoff link |
| 8 Start | Sets password and authenticator in RentalOS and runs RentalOS's onboarding wizard | RentalOS (not the website) | Website tracks activation through RentalOS platform webhooks and sends lifecycle emails |
| 9 Buy | Chooses a plan and pays | RentalOS in-app billing (TASK-184 there) | Website only links there; never takes payment |
| 10 Succeed | Learns how to do things, builds integrations, follows changes | Help centre, developer portal, changelog, status link | Searchable help (also used by RentalOS AI-15), API reference from RentalOS's OpenAPI |

## 4. Who it is for

| Audience | What they need from the site |
| --- | --- |
| Owner or general manager of an independent rental company (20–2,000 vehicles) | "Will this run my whole business, what does it cost, can I switch without pain?" |
| Franchisee of a global brand | Multi-branch, brand interfaces, channels, reporting |
| Leasing company manager | Quotes, credit, contracts, billing, IFRS 16, end-of-lease |
| Chauffeur and transfer operator | Dispatch, driver app, flight tracking, corporate billing |
| Corporate or government fleet manager | Maintenance, fuel, assignments, tracking, cost control |
| Mixed operator (our main target) | All of the above in one system |
| Finance lead / accountant | Ledger, accounting connectors, tax, e-invoicing |
| IT lead / developer at an operator or partner | API, webhooks, SDK, security, SSO, data residency |
| Partners (OTAs, brokers, telematics, accounting, resellers) | Integration docs, partner programme |
| Existing RentalOS users | Help articles, guides, changelog, status |
| Press, candidates | About, press kit, careers |

Regions in order (same as RentalOS): Middle East, Africa and island markets, India, then Europe and the US. Languages: English, French, Arabic (right-to-left) at launch; Hindi later.

## 5. What makes the website different

1. **Honest by construction.** Every feature shows its real status and plan from one data file. Prices come from RentalOS. No made-up customers, logos, quotes, numbers or certifications (`CONTENT.md` claims rules, enforced by a content check in CI).
2. **Shows the whole product.** One page for every module and every AI feature, with real screenshots captured automatically from RentalOS's demo tenant in en, fr and ar.
3. **Trial to working workspace in minutes.** No card, optional sample data, created by RentalOS itself, so what you try is the real product.
4. **AI where it helps a buyer.** A site assistant that answers from our published pages with links (and says "I don't know" otherwise). A migration readiness check that maps a prospect's export headers to RentalOS fields. A lead summary for sales. Translation drafts for content.
5. **Open.** Public API reference, webhooks, SDK and integration directory for anyone, without signing up.
6. **Global.** en, fr, ar with proper right-to-left; region pages; prices shown in USD with a clearly labelled approximate local currency.
7. **Fast and private.** Static pages from a CDN, Lighthouse 95+ on mobile, cookieless analytics, no ad trackers at launch.

## 6. Scope by release

Detailed acceptance criteria are in `PRD.md`.

| Release | Content | Phases |
| --- | --- | --- |
| W0 Foundation | Monorepo, CI, design system, i18n, content pipeline, layout, SEO base, analytics, staff console sign-in | 0–1 |
| W1 Launch (early access) | Home, product, modules, AI, apps, solutions, regions, pricing (if published), integrations directory, company, trust, legal, demo booking, early access, contact, newsletter, blog, roadmap, CRM sync, console leads | 2–3 |
| W2 Trial | Trial signup with email code, RentalOS provisioning and handoff, lifecycle emails from RentalOS events, migration readiness check, ROI calculator | 4 |
| W3 Help and developers | Help centre with search, developer portal with API reference, guides, changelog, site assistant, glossary | 5–6 |
| W4 Growth | Case studies (only real ones), comparison pages (after legal review), partner programme, product tour, Hindi, experiments | 7 |

## 7. Out of scope

- Car booking for operators' end customers (the booking engine).
- Subscription billing, invoices and payment for RentalOS plans (RentalOS `platform-billing`).
- Sign-in to RentalOS itself (the website only links to RentalOS).
- A CMS, until Git-based content slows the team down (ADR-006).
- Community forum, live chat with people (the assistant hands over to a form or demo booking), paid ads tracking at launch.

## 8. Success measures

- Lighthouse 95+ (performance, accessibility, best practices, SEO) on mobile for the 20 main pages; Core Web Vitals "good" at the 75th percentile.
- Visitor to demo or early-access request conversion tracked by source and page (no target until there is a baseline).
- Trial (W2): signup to workspace created in under 2 minutes at the 95th percentile; created to activated (owner signed in) above 70%; activated to onboarding finished tracked.
- Site assistant: 85% correct with a link on its evaluation set, 0 invented prices, dates or features.
- Zero content-check failures in production (no claim without status, no hard-coded price).
- Help centre: share of RentalOS in-app help clicks that end on an article without a support request (once RentalOS reports it).
