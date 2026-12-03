# Architecture

## Goals and constraints

- Static HTML for every page (Astro static output) — fast, cheap to host, fully crawlable.
- No backend or database. Personal data never leaves the browser.
- Minimal JavaScript: each calculator ships one small script; Chart.js (doughnut parts only) is loaded lazily when the chart scrolls into view.
- Calculation logic is plain TypeScript in `src/utils/`, independent of Astro and the DOM, so it can be reused unchanged by a PWA, Tauri or Capacitor shell.

## Layers

| Layer | Location | Notes |
| --- | --- | --- |
| Domain logic | `src/utils/time.ts`, `allocation.ts`, `schedule.ts`, `sleep.ts`, `work.ts`, `weekly.ts`, `calendar.ts`, `share.ts` | Pure functions, whole-minute arithmetic, unit-tested |
| Validation & safety | `src/utils/validation.ts`, `export.ts`, `storage.ts`, `analytics.ts` | Strict parsing (no silent changes), CSV formula-injection guard, namespaced storage, analytics whitelist |
| Configuration & data | `src/data/` | Site/ads/analytics config, navigation, defaults, schedule templates, affiliates, redirects |
| Presentation | `src/components/`, `src/layouts/`, `src/pages/` | Astro components; calculators render real HTML on the server, then a script enhances them |
| Browser glue | `src/scripts/` | DOM helpers (textContent only, toast, debounce), lazy chart, theme, clock format, service-worker registration |
| Build tooling | `scripts/` | Service-worker finalisation, post-build verification, icon generation |

### Two calculation modes

- **Allocation** (`allocation.ts`): durations only. `remaining = 1440 − total`; excess is reported separately as `overMinutes` and the UI hides percentages and the chart when over 24 h.
- **Chronological schedule** (`schedule.ts`): start/end times. Ranges crossing midnight are split into two intervals; overlapping intervals are merged before totals, so scheduled time never exceeds 24 h. Overlaps and gaps are reported explicitly.

### Time zones and daylight saving

Planners model a nominal 24-hour day with clock times (what people plan with). For real date-based durations, `elapsedMinutesBetweenDates()` uses absolute timestamps, so DST transitions are correct (tested with Italian spring/autumn changes). This is documented to users in the schedule planner FAQ and working-hours guide.

### Progressive enhancement

Calculator rows, default values, totals, instructions, examples and FAQs are all in the initial HTML. Scripts take over the same markup (row templates come from the same Astro component), so there is no layout shift. A `<noscript>` notice explains that live updates need JavaScript.

### Keeping and moving a plan

All of this is client-side; nothing is uploaded.

- **Work in progress.** The 24-hour calculator stores its rows under `allocation`, and the schedule planner stores a draft under `schedule-draft`, on every change (debounced, flushed on `pagehide`). Nothing is written until the visitor changes something. Named schedules (`schedules`) are still saved explicitly; the planner states whether the draft matches the saved copy.
- **Undo.** Structural changes (remove, sort, fill a free period, template, blank, switch schedule, restore defaults) take a one-level checkpoint. Typing afterwards withdraws it, so undo never discards typed edits.
- **Share links** (`share.ts`). A schedule is encoded as base64url JSON in the URL fragment (`#plan=…`), which browsers do not send to servers. Decoding validates every field and rejects anything malformed. An opened link is shown without touching stored data until the visitor edits or saves it.
- **Calendar export** (`calendar.ts`). Builds an iCalendar file with floating local times (no time zone), optional daily/weekday/weekend recurrence, RFC 5545 escaping and line folding.
- **Clock format** (`scripts/clock.ts`). Results use the browser locale's 12- or 24-hour clock so they match `<input type="time">`; `ClockToggle.astro` lets the visitor override it (stored under `clock`).
- **Toasts.** `toast()` writes to the `#app-toast` live region in `BaseLayout`, which shares one stack with the service-worker update notice so neither covers the other.

## PWA

- `public/manifest.webmanifest` with standard and maskable icons and shortcuts.
- `public/sw.js` is finalised after each build by `scripts/pwa-integration.mjs`: it gets a content-hash version and a precache list (core calculators + hashed bundles).
- Strategies: network-first for HTML (fresh after deploys, cached/offline fallback), cache-first for hashed `/_astro/` assets, stale-while-revalidate for other same-origin files. Third-party requests are never intercepted.
- Old caches are deleted on activation. A new worker waits until the user clicks **Reload** in the update toast, so a page is never swapped mid-use.
- Schedules live in `localStorage`, never in caches.
- The service worker is registered only in production builds.

## Future desktop and mobile apps

1. **Installable PWA (now).** Covers Android, Windows, macOS, ChromeOS and iOS (Add to Home Screen).
2. **Tauri (desktop), if needed.** Point Tauri at `dist/`. `localStorage` works in the webview; swap `browserStore()` for a Tauri store adapter implementing the same `LocalStore` interface if file-based storage is wanted.
3. **Capacitor (Android/iOS), if store distribution is needed.** Same approach: bundle `dist/`, optionally replace the storage adapter with Capacitor Preferences.

Because domain logic lives in `src/utils/` with no DOM or Astro imports, none of it needs rewriting.

## Development phases (as delivered)

1. Scaffold, configuration, directory structure.
2. Calculation utilities + 33 unit tests.
3. Layouts, SEO head, design system, shared components.
4. Calculators: allocation, schedule, sleep, work (day/week), frequency-based (chores, exercise, personal), weekly exercise planner.
5. Calculator pages with instructions, examples, FAQs, related links.
6. Content collection and 7 guides.
7. Ad slots (disabled), affiliate system (empty), product guides.
8. Legal pages, 404, offline, install.
9. PWA (manifest, icons, service worker, update flow).
10. Build verifier, CI, documentation.

## Known risks and trade-offs

| Risk | Mitigation |
| --- | --- |
| Similar-intent pages (e.g. 24-hour calculator vs time-allocation calculator) competing or looking thin | Near-duplicate URLs 301-redirect to a single canonical page; sleep sub-pages have distinct intent, focused UI and unique examples |
| AdSense approval depends on content quality and policies outside our control | Ads are disabled by default; the site is fully usable without them |
| Consent requirements in the EEA (incl. Italy) | No non-essential cookies are set today; enabling ads/analytics requires a Google-certified CMP (see MONETIZATION.md) |
| Health-related content (YMYL) | Claims limited to cited WHO/CDC/AASM guidance; clear "not medical advice" notices; human review before publishing |
| `localStorage` can be cleared by the browser or user | Clear messaging; CSV export and share links for backups |
| Service worker serving stale content | Network-first HTML, versioned caches, user-confirmed updates, `no-cache` headers on HTML/sw.js |
| Astro HTML compression removing inline whitespace | `compressHTML: false` in `astro.config.mjs` (gzip/brotli on the server handles size) |
