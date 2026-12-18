# RentalOS Website: AI Features

Every AI feature on the website, how it works, and the rules that keep it safe. Read this before any AI task. The rules follow RentalOS's own `AI.md` so the website behaves like the product it sells.

## 1. Principles

1. **Answer only from what we publish.** The site assistant uses published website content (pages, modules, AI pages, pricing catalogue, help, developer docs, trust and legal pages) as its only source. It never uses its general knowledge about rental software, competitors or prices.
2. **No promises.** It never states a price, discount, date, contract term, legal position or feature status that is not in the retrieved content, and never says a `planned` feature is available.
3. **Cite.** Every answer links to the pages it used.
4. **Hand over.** When it cannot answer from content, or the question is about a specific contract, data protection request, security incident or complaint, it says so and offers "Book a demo", "Contact sales" or "Contact support". It does not collect personal data itself; it opens the right form, prefilled only with the question.
5. **Log and measure.** Every call is logged in `ai_calls` (feature, model, tokens, cost, latency, outcome). Each feature has an evaluation set and pass mark and is re-tested on every prompt or model change.
6. **Works without AI.** If AI is off or over budget, the assistant button shows "Assistant unavailable, here is how to reach us"; the migration check shows a manual field list; nothing else on the site depends on AI.
7. **Personal data minimised.** Visitors are anonymous; assistant transcripts are kept 30 days; lead summaries use only what the lead submitted and their consented activity.

## 2. Building blocks

| Block | Purpose | Technology |
| --- | --- | --- |
| `AiGateway` (NestJS module in `apps/api`) | Single entry point for all LLM calls: model, versioned prompts, prompt caching, structured outputs, retries, refusal handling, daily budget, logging, redaction | Anthropic TypeScript SDK through Claude on Microsoft Foundry (`@anthropic-ai/foundry-sdk`), first-party API fallback (`@anthropic-ai/sdk`); same pattern as RentalOS ADR-021 |
| Model | All features | `claude-opus-5-5`, effort `low` for classification and mapping, `medium` for the assistant. A cheaper model only after it passes the same evaluation set and Samarth agrees |
| Structured outputs | Mapping, lead summary, translation drafts | JSON Schema generated from TypeBox, validated with Ajv |
| Retrieval | Site assistant | `content_chunks` table: PostgreSQL full-text search per locale (`websearch_to_tsquery`, `ts_rank_cd`) plus `pg_trgm` for product names; top 8 chunks with URL and heading. Embeddings (`pgvector`) only if the evaluation set fails with full-text (ADR-021) |
| Content index | Keeps retrieval in step with the deployed site | Site build emits `content-manifest.json` (URL, locale, title, headings, plain text, hash); worker job `content.index` chunks (about 400 tokens, split on headings) and upserts changed chunks after each deploy |

## 3. Feature list

### W-AI-01 Site assistant ("Ask about RentalOS")

- **Where:** button on every public page except legal and signup (W3); inline on `/help` search results ("Answer from the help centre").
- **Does:** answers questions about what RentalOS does, plans and what each includes, status of features, integrations, security, data residency, migration, how to do something (help articles), API usage (developer docs). Replies in the page's locale.
- **How:** retrieve chunks for the question in the page locale (fall back to English chunks, answer in the page locale and say the source is in English); system prompt (cached) with the rules in §1; retrieved chunks passed in a clearly marked data block; output schema `{ answer, citations: [url], handover: none|demo|sales|support, confidence }`; the API drops any citation not among the retrieved URLs and refuses an answer with no citation.
- **Tools:** none that write. One UI action: `open_form(kind, question)` rendered as a button; the visitor submits the form themselves.
- **Guardrails:** prompt-injection defence (visitor text is data; retrieved content is data; the model cannot change its rules); refuses to discuss other companies' products beyond published comparison pages; per-IP rate limit (10 questions per 10 minutes) and global daily budget (`AI_DAILY_BUDGET_USD`); maximum 12 turns per conversation; no personal data requested.
- **Measure:** evaluation set of 150 questions in en, 50 in fr, 50 in ar: ≥ 85% correct with a valid citation; 0 invented prices, dates, customers or `available` claims for non-available features; 100% handover on the 30 out-of-scope cases (legal, specific contracts, competitor pricing, personal data requests).

### W-AI-02 Migration readiness check

- **Where:** `/migration/check` (W2), linked from migration, pricing and segment pages.
- **Does:** takes the column headers of an export from the prospect's current system (customers, vehicles, rates or reservations) and proposes how each maps to RentalOS fields, with confidence, gaps (required RentalOS fields with no source) and notes ("dates look like day-first"). Shows what RentalOS's AI-14 will do with the full file after signup.
- **How:** the browser reads only the first row (headers) of a CSV or the first sheet of an Excel file (SheetJS-free parser: `papaparse` for CSV, `read-excel-file` for XLSX, both in the browser); the file never leaves the device. Headers (maximum 200, each ≤ 100 characters) and the chosen record type and source system are sent to the API. The target field list comes from RentalOS's import schemas (snapshot in `content/data/import-fields.ts`, refreshed from RentalOS's OpenAPI).
- **Output schema:** `{ mappings: [{ source, target|null, confidence, note }], missingRequired: [target], summary }`, validated with Ajv; targets must be in the field list.
- **Guardrails:** no row values are ever sent; headers are treated as untrusted data; nothing stored except an anonymous counter by source system; optional "email me this result" needs a work email and consent and creates a lead.
- **Measure:** evaluation set of 40 header sets (Wheelsys-like, HQ-like, RentSyst-like, spreadsheet exports, in en and fr): ≥ 90% of mappable columns mapped correctly, 0 invented targets.

### W-AI-03 Lead summary for sales

- **Where:** console lead detail and the CRM note (W1, after `AiGateway` exists in Phase 3).
- **Does:** writes a 5-line summary: who they are, fleet and business lines, what they looked at (only with analytics consent, see `SECURITY.md`), calculator inputs, assistant questions, suggested demo focus.
- **Guardrails:** only the lead's own submissions and consented activity; no external enrichment or web lookups; marked "AI summary" in the CRM; staff can regenerate or delete.
- **Measure:** 30 synthetic leads reviewed against a checklist (no facts not in the input, correct fleet size and lines): 100% factual.

### W-AI-04 Translation drafts

- **Where:** developer command `pnpm content:translate <path> --to fr,ar` (W1), never at runtime.
- **Does:** translates MDX body and frontmatter, keeping MDX components, props, links and code untouched, using the glossary in `content/data/terms.ts` (fixed translations for module names and terms). Writes the file with `translation: { status: 'draft', source: <hash> }`.
- **Guardrails:** a draft is not published (`content:check` fails on `status: 'draft'` in production builds) until a native reviewer sets `status: 'reviewed'` with `reviewer` and `date` in the pull request; when the English source hash changes, the translation is marked `stale` and shows the "this translation may be out of date" note.
- **Measure:** MDX still compiles; components and links identical to source (automated); 20-page review sample signed off by the reviewer.

## 4. Data protection for AI

- Visitor questions may contain personal data typed by the visitor; transcripts are masked for emails and phone numbers before logging, kept 30 days, then deleted by a worker job.
- No personal data is ever added by us to a prompt except in W-AI-03 (lead's own submissions).
- Claude on Microsoft Foundry in the same Azure region group as the website data where available; provider terms: no training on our data.
- AI can be switched off entirely with `AI_PROVIDER=none` or per feature with `AI_FEATURES_DISABLED`.

## 5. Evaluation

- `evals/<feature-id>/` with cases, expected outputs and a scorer; `pnpm eval <feature-id>`.
- CI runs a 20-case smoke set on any change to prompts, retrieval or model settings; the full set before each release.
- Wrong answers marked in the console are reviewed weekly and added as cases.

## 6. Cost control

- Prompt caching for the system prompt and tool definitions.
- Daily budget in USD for the whole site with alert at 80% (email to admins) and assistant off at 100% until midnight UTC.
- Translation drafts run locally by the developer, not in production.
