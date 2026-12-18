# RentalOS Website: Design System

The website must look like the product it sells: the same colours, type and calm. RentalOS is a work tool designed for speed and density. The website uses the same tokens with a more generous scale for reading and persuasion. Tokens are **copied** from RentalOS (`packages/ui/src/tokens/tokens.ts` there) into `packages/ui/src/tokens/tokens.ts` here, with a test that fails if a shared token value differs from the committed RentalOS snapshot (ADR-007).

## Style

- Neutral, professional, high-contrast, light by default with dark theme following `prefers-color-scheme` and a toggle in the footer.
- Product screenshots are the hero of most pages, framed in a simple device or browser frame using tokens.
- Status always shown with colour **and** text or icon (status badges, plan badges).
- AI content uses the RentalOS AI marker: sparkle icon and violet tint (`--color-ai`, `--color-ai-tint`), on AI pages, AI cards and the site assistant.
- No stock imagery of "happy customers" presented as customers. Illustrations are simple line drawings in tokens (vehicles, counters, inspections), drawn as SVG components.

## Typography

- Fonts: Inter (Latin), Noto Sans Arabic (Arabic), Noto Sans Devanagari (Hindi, W4), self-hosted with Fontsource, `font-display: swap`, subset per locale.
- Product scale (from RentalOS, used in the console, tables and help): 0.75, 0.875, 1, 1.125, 1.25, 1.5, 2 rem.
- Marketing additions: `display-1` 3.75 rem (mobile 2.5), `display-2` 3 rem (mobile 2.125), `heading-1` 2.25 rem (mobile 1.75), `heading-2` 1.75 rem (mobile 1.5), `lead` 1.25 rem, line height 1.15 for display, 1.6 for body; measure 65–75 characters.
- Arabic: line height +0.1 over Latin; no letter-spacing; no italics.
- Numbers in pricing and tables use tabular figures; money right-aligned (logical end) with the currency code.

## Colour tokens

Use RentalOS's tokens unchanged (`--color-bg`, `--color-surface`, `--color-border`, `--color-text`, `--color-text-muted`, `--color-primary` #1F5EFF / #5C8BFF, `--color-success`, `--color-warning`, `--color-danger`, `--color-info`, `--color-ai`, `--color-ai-tint`, `--color-on-primary`, `--color-focus-ring`). Contrast rules are the same: text, muted text and status colours at 4.5:1 on `surface`; warning text on a surface, not on `bg`.

Marketing additions (new tokens, both themes, contrast-tested the same way):

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--color-band` | #EEF3FF | #131A2B | Alternating section background |
| `--color-band-strong` | #0F1A3D | #0B1022 | Final CTA band, footer |
| `--color-on-band-strong` | #FFFFFF | #E9ECF1 | Text on the strong band |
| `--color-status-planned` | = text-muted | = text-muted | `planned` badge outline |

Status badges: `available` (success), `pilot` (info), `in_development` (warning outline, text "In development"), `planned` (muted outline, text "Planned"). Plan badges: Starter, Growth, Enterprise in neutral outline; Add-on in AI-free primary outline.

## Shape, spacing, elevation

- RentalOS spacing scale (4, 8, 12, 16, 24, 32, 48) plus section spacing 64, 96, 128 px (mobile 48, 64, 80).
- Radius: 6 px controls, 10 px cards, 16 px screenshot frames and large feature cards, 999 px chips.
- Elevation: one shadow for popovers, dialogs and screenshot frames; cards use borders.
- Content width: 1200 px max for marketing, 760 px for articles, 1440 px for the console.
- Right-to-left: logical utilities only (`ms-`, `pe-`, `start-`, `text-start`, `rounded-s`, `border-e`); direction icons get `rtl:-scale-x-100`; screenshots in Arabic pages are the Arabic RentalOS screenshots.

## Layout

- Header: logo, mega menu (Product, Solutions, Pricing, Integrations, Resources, Developers, Company), language switcher, "Sign in" (link to RentalOS), primary CTA by `SITE_MODE`. Sticky, shrinks on scroll, full-screen menu on mobile.
- Footer: navigation columns, trust links, legal links, newsletter sign-up, language and theme switchers, status link, social links, company details.
- Breadcrumbs on every page except home.
- Console uses the RentalOS back-office layout (left navigation, top bar, data tables) at the compact density.

## Components (in `packages/ui`)

Marketing: `Hero`, `ProofStrip`, `ProblemAnswer`, `AreaTiles`, `ModuleCard` (with status and plan badges), `ModuleGrid` (filter by area, status, plan), `FeatureList`, `StepFlow` (numbered steps, mirrored in right-to-left), `StateDiagram` (statuses from data), `ScreenshotFrame` (light/dark and locale-aware `srcset`), `ScreenshotCarousel` (keyboard and swipe), `AiBand`, `AiPrinciples`, `IntegrationLogoGrid` (name-only fallback), `IntegrationFilter`, `PlanCard`, `BillingToggle`, `PriceCalculator`, `ComparisonTable` (sticky header, collapsible groups), `CurrencySelect`, `RoiCalculator`, `Faq` (Radix accordion + FAQPage data), `CtaBand`, `TestimonialCard` (renders only with a `references.ts` entry), `LogoWall` (same rule), `StatusBadge`, `PlanBadge`, `Feature` (inline feature mention with badges), `Callout`, `Tabs`, `CodeBlock` (copy button, Shiki), `ApiReference` (Scalar wrapper with tokens), `ArticleLayout`, `Toc`, `AuthorCard`, `Newsletter`, `LanguageSwitcher`, `ThemeSwitcher`, `MegaMenu`, `Breadcrumbs`, `SearchBox`, `AssistantPanel` (drawer, AI marker, citations, handover buttons), `CookieNotice` (informational, only lists what is used; no consent needed for the cookieless setup).

Forms (same as RentalOS `forms`): `Field`, inputs with inline validation, `PhoneInput` (`libphonenumber-js`), `CountrySelect`, `Combobox`, `Checkbox` for consents (never pre-ticked), `Stepper` (demo and signup), `CodeInput` (6 boxes, paste-friendly, `autocomplete="one-time-code"`), `FormErrorSummary`, `Turnstile`.

Console: copy RentalOS's `DataTable` pattern (virtualised, saved views, filters, export), `Timeline`, `StatusChip`, `Drawer`, `Dialog`, `Toast`.

## Motion

- Subtle only: fade and 8 px rise on section reveal (once), screenshot crossfade in carousels. No parallax, no scroll-jacking, no auto-playing video with sound.
- `prefers-reduced-motion: reduce` turns every animation off.

## UX requirements

- Every page has one primary CTA visible above the fold on mobile and desktop.
- Forms ask only for what is needed; optional fields are marked "optional"; consents are separate, unticked checkboxes with a link to the privacy notice.
- Errors say what went wrong and what to do next, in plain words, next to the field and in the summary.
- The pricing calculator updates instantly and shows the breakdown (base, minimum applied, add-ons, yearly saving) on screen, not on hover only.
- The signup flow keeps progress if the visitor reloads (state in the server-side signup record and a cookie), and never asks for the same information twice.
- Language switcher keeps the visitor on the same page in the other locale (or that page's English version with a note).
- Accessibility: WCAG 2.2 AA; focus visible; skip link; labels on all inputs; screen-reader names for icon buttons; target size at least 24 by 24 px (44 by 44 on touch for main actions); carousels pausable.
