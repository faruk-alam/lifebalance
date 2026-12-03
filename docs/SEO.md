# SEO architecture

## What is built in

- Static, server-rendered HTML for every page, including calculator defaults, instructions, examples and FAQs.
- One `<h1>` per page, semantic sections, breadcrumbs (visible + `BreadcrumbList` JSON-LD).
- Unique `<title>`, meta description and absolute canonical URL per page (`BaseLayout.astro`), derived from `SITE_URL`.
- Open Graph and Twitter card tags with a 1200×630 default image.
- `sitemap-index.xml` via `@astrojs/sitemap` (excludes 404, offline and redirect pages).
- `robots.txt` generated from `src/pages/robots.txt.ts` with the sitemap URL.
- Trailing-slash URLs everywhere (`trailingSlash: 'always'`), enforced by `.htaccess`.
- 301 redirects for consolidated URLs (`src/data/redirects.mjs` + `.htaccess`).
- Correct 404 page (`noindex`, no canonical) served via `ErrorDocument`.
- `npm run verify` fails the build on: missing title/description/canonical/OG tags, duplicate titles/descriptions/canonicals, multiple or missing `<h1>`, accidental `noindex`, broken internal links, invalid JSON-LD, review/rating schema, images without `alt`, duplicate element IDs, and sitemap mismatches.

## URL map

| URL | Purpose |
| --- | --- |
| `/` | Home with primary 24-hour calculator |
| `/24-hour-calculator/` | Time allocation (canonical for "time allocation calculator") |
| `/daily-schedule-planner/` | Chronological planner (canonical for "daily time planner") |
| `/sleep-calculator/` | All sleep modes |
| `/bedtime-calculator/`, `/wake-up-calculator/`, `/sleep-duration-calculator/` | Focused sleep tools with distinct examples |
| `/working-hours-calculator/`, `/weekly-working-hours-calculator/` | Daily vs weekly work |
| `/household-chores-calculator/` | Chores |
| `/exercise-time-calculator/`, `/weekly-exercise-calculator/` | By activity vs day-by-day with WHO comparison |
| `/personal-time-calculator/` | Personal activities |
| `/calculators/` | Hub |
| `/guides/`, `/guides/<slug>/` | Editorial content |
| `/sleep-products/`, `/fitness-products/`, `/productivity-products/` | Buying criteria (+ affiliate products when added) |
| `/about/`, `/contact/`, `/privacy-policy/`, `/cookie-policy/`, `/terms-and-conditions/`, `/affiliate-disclosure/`, `/install/` | Trust & legal |
| `/time-allocation-calculator/` → `/24-hour-calculator/` | 301 (avoids duplicate content) |
| `/daily-time-planner/` → `/daily-schedule-planner/` | 301 (avoids duplicate content) |

## Structured data policy

Used: `WebSite`, `Organization` (home), `WebPage` (all indexable pages), `BreadcrumbList`, `Article` (guides only).

Deliberately **not** used:

- `FAQPage` — Google restricts FAQ rich results to authoritative government and health sites; FAQs remain visible HTML.
- `SoftwareApplication`/`WebApplication` — Google requires ratings or reviews for rich results, and we will not fabricate them.
- `Review`/`AggregateRating`/`Product` ratings — only allowed for genuine, first-hand reviews. The verifier blocks them by default.

Validate after changes with Google's Rich Results Test and the Schema Markup Validator.

## Checklist for every new page

- [ ] URL is short, descriptive, lowercase, hyphenated and ends with `/`.
- [ ] The page answers a distinct search intent (not a reworded duplicate of an existing page).
- [ ] Unique title ≤ 70 characters including " | DailyBalance", primary phrase near the start.
- [ ] Unique meta description of 70–170 characters describing what the user can do.
- [ ] Exactly one `<h1>`; headings in order (h2 → h3).
- [ ] Introduction explains what the page/tool does.
- [ ] Calculator pages: working tool, "how to use", worked examples, FAQs, related tools and guides.
- [ ] Health/legal statements cite authoritative sources; planning advice is labelled as such.
- [ ] At least 2–3 relevant internal links to the page from existing pages (navigation, related tools, guides).
- [ ] Images have meaningful `alt` text (or `alt=""` if decorative), explicit width/height, lazy loading below the fold.
- [ ] Breadcrumbs passed to the layout.
- [ ] No `noindex` unless intentional.
- [ ] Added to `PRECACHE_PAGES` in `scripts/pwa-integration.mjs` if it should work offline.
- [ ] `npm run verify` passes.
- [ ] After deploy: URL Inspection in Search Console → Request indexing.
