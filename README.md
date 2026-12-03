# DailyBalance

**Plan Your 24 Hours. Balance Your Life.**

DailyBalance is a static-first, privacy-friendly 24-hour planner built with Astro, TypeScript and Tailwind CSS. It combines connected time calculators — 24-hour allocation, a chronological daily schedule planner, sleep, working hours, household chores, exercise and personal time — with original guides, an SEO-ready page structure, AdSense-ready ad slots, a transparent affiliate system and an installable PWA.

No backend, no database and no account: every calculation runs in the browser, and saved schedules and work in progress stay in `localStorage`. Schedules can be moved between devices with a share link and added to a calendar as an `.ics` file — both generated on the device.

## Quick start

Requirements: Node.js ≥ 22.23 and npm.

```bash
npm install
npm run dev        # http://localhost:4321 with hot reload
npm test           # unit tests for all calculation utilities
npm run build      # static production build in dist/
npm run preview    # serve dist/ locally (service worker active)
npm run verify     # tests + build + SEO/link/PWA checks — run before every deploy
npm run check      # TypeScript and Astro diagnostics
npm run icons      # regenerate PNG icons, favicon.ico and OG image from public/favicon.svg
```

Copy `.env.example` to `.env` and set `SITE_URL` to your production origin before deploying. Canonical URLs, the sitemap, `robots.txt` and Open Graph tags all derive from it.

## Project structure

```
src/
  components/            Shared UI (Header, Footer, AdSlot, FAQ, ToolCard…)
    calculators/         Interactive calculators (markup + client script per component)
  content/guides/        Markdown/MDX guides, grouped by topic folder (sleep/, productivity/, fitness/…)
  content.config.ts      Content collection schema (validated frontmatter)
  data/                  Central configuration: site.ts (ads, analytics), navigation, defaults, affiliates, redirects
  layouts/               BaseLayout (SEO, schema, PWA), CalculatorLayout, ProductGuideLayout, ProseLayout
  pages/                 One file per URL (static routes)
  scripts/               Browser-only helpers (DOM, chart lazy-loading, theme, service-worker registration)
  styles/global.css      Tailwind v4 theme and component classes
  utils/                 Framework-independent TypeScript logic (time, allocation, schedule, sleep, work, weekly,
                         calendar, share, validation, storage, export, analytics, seo)
public/                  Static files: manifest, service worker, icons, images, .htaccess
scripts/                 Build tooling: PWA integration, build verifier, icon generator
tests/                   Vitest unit tests
docs/                    Architecture, deployment, SEO, content, monetisation, analytics and QA guides
```

## Documentation

| Topic | File |
| --- | --- |
| Architecture, phases, risks, PWA & future apps | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| Local development, GitHub, Hostinger, domain, HTTPS, Search Console, maintenance | [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) |
| SEO architecture and the per-page checklist | [docs/SEO.md](docs/SEO.md) |
| Adding and updating guides and calculator pages | [docs/CONTENT.md](docs/CONTENT.md) |
| AdSense, consent (EEA/Italy) and affiliate marketing | [docs/MONETIZATION.md](docs/MONETIZATION.md) |
| GA4, Search Console and the measurement plan | [docs/ANALYTICS.md](docs/ANALYTICS.md) |
| Testing, performance, accessibility and release checklist | [docs/QA.md](docs/QA.md) |

## Before going live

- [ ] Set `SITE_URL` (`.env` locally, repository variable in GitHub Actions).
- [ ] Replace `contactEmail` and `operator` in `src/data/site.ts`.
- [ ] Have the privacy policy, cookie policy and terms reviewed for your situation.
- [ ] Have a human editor review every guide and update its `reviewed` date.
- [ ] Run `npm run verify` with zero errors.
- [ ] Run the checks in [docs/QA.md](docs/QA.md).

The site is **not** approved for AdSense or any affiliate programme by default; ads are disabled and no affiliate products are listed until you add real, approved credentials and evaluated products.
