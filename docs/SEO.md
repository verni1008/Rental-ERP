# RentalOS Website: SEO, Localisation and Performance

## 1. URLs

- English at the root (`/pricing`), French at `/fr/pricing`, Arabic at `/ar/pricing`, Hindi at `/hi/pricing` (W4). Slugs stay in English in every locale.
- Lower-case, hyphenated, no trailing slash, no file extensions, no query strings for content.
- A renamed page keeps a permanent redirect (308) from its old URL; redirects live in `content/data/redirects.ts`, tested in CI.
- Locale detection: no automatic redirect on the root based on `Accept-Language` (bad for crawlers and shared links). Instead, a dismissible banner suggests the visitor's language when it differs; the choice is remembered in a first-party cookie (`site_locale`, functional, listed in the cookie policy).

## 2. Metadata on every page

- `<title>`: page title · RentalOS (≤ 60 characters); `meta description` 140–160 characters, unique, from frontmatter.
- Canonical URL to itself in its own locale.
- `hreflang` links for every locale where a **reviewed** translation exists, plus `x-default` to English. Pages that fall back to English do not list that locale.
- Open Graph and Twitter cards: title, description, image generated with `next/og` per page and locale (1200×630, tokens, right-to-left for Arabic).
- `noindex` on: preview and staging environments (also `X-Robots-Tag`), `/console/*`, `/signup/*` after step 1, `/newsletter/*`, `/preferences`, `/help/search`, thank-you pages.

## 3. Structured data (JSON-LD)

| Page | Types |
| --- | --- |
| Every page | `Organization` (name, URL, logo, sameAs), `WebSite` with `SearchAction` to `/help/search` (W3), `BreadcrumbList` |
| Home, `/product`, `/pricing` | `SoftwareApplication` (`applicationCategory: BusinessApplication`, `operatingSystem: Web, iOS, Android`); `offers` only when `PRICING_PUBLISHED=true`, built from the plan catalogue |
| FAQ sections | `FAQPage` |
| Blog, guides, changelog | `Article` (author, dates, image) |
| Help articles | `TechArticle`; `HowTo` only for real step-by-step articles |
| Glossary terms | `DefinedTerm` inside a `DefinedTermSet` |
| Integration pages | None beyond breadcrumbs (avoid implying partnership) |

Never add `Review` or `AggregateRating` markup (we have no reviews to show).

## 4. Sitemaps, robots and AI crawlers

- `/sitemap.xml` is an index of per-locale sitemaps (`/sitemaps/en.xml`, `/sitemaps/fr.xml`, …) with `lastmod` from content dates and `xhtml:link` alternates.
- `/robots.txt`: allow all public paths; disallow `/console`, `/api`, `/signup/`, `/newsletter/`, `/preferences`; link the sitemap index. Production only; staging disallows everything.
- `/llms.txt`: a short Markdown map of the site (what RentalOS is, main sections, links to product, pricing, docs and help) for AI assistants; generated from navigation data.
- RSS for blog and changelog.

## 5. Content SEO

- One primary topic per page; H1 once; headings in order; descriptive link text (no "click here").
- Internal links: every module page links to its area page, its AI pages, related modules and at least one help article (W3); every blog post links to one product page.
- Region pages are real translations with region-specific facts, not duplicates with a city swapped in.
- Images: descriptive file names, alt text, width and height set, AVIF/WebP with `srcset`, lazy below the fold, hero image `fetchpriority="high"`.

## 6. Performance budgets (CI-enforced with Lighthouse CI on the 20 main pages, mobile profile)

| Metric | Budget |
| --- | --- |
| Lighthouse performance, accessibility, best practices, SEO | ≥ 95 each |
| LCP (lab, mobile) | ≤ 2.0 s |
| CLS | ≤ 0.05 |
| Total blocking time | ≤ 150 ms |
| JavaScript per marketing page (gzip, first load) | ≤ 150 KB |
| Fonts per locale (woff2, subset) | ≤ 120 KB |
| Hero image | ≤ 180 KB |

Techniques: React Server Components by default; client components only for interactive parts; no client-side state library on marketing pages; the assistant, calculator, scheduler embed and API reference load on demand (dynamic import on interaction or visibility); third-party scripts only Turnstile (on forms) and Umami (deferred).

## 7. Localisation workflow

1. English MDX is written and reviewed.
2. `pnpm content:translate` creates fr and ar drafts (W-AI-04) with `translation.status: draft`.
3. A native reviewer edits and sets `status: reviewed` in the pull request.
4. When English changes, the source hash changes and translations become `stale`: still published with an "updated in English" note until re-reviewed; the content check lists stale pages in the pull request summary.
5. UI strings (`packages/i18n`) follow the same review rule; ICU plurals for Arabic (zero, one, two, few, many, other).
