# Testing, performance and release checklist

## Automated

| Command | Covers |
| --- | --- |
| `npm test` | Calculation utilities: conversions, remaining time, percentages, exact/under/over 24 h, zero durations, midnight crossings, overlaps, gaps, category totals without double counting, current/next activity, schedule templates free of overlaps, DST-aware elapsed time, sleep with fall-asleep buffer, weekday/weekend comparison, weekly totals, work days/weeks and overtime, validation, CSV injection guard, calendar (.ics) export incl. overnight events, recurrence and line folding, share-link round trip and rejection of malformed links, local storage namespace and deletion, analytics privacy whitelist |
| `npm run check` | TypeScript and Astro diagnostics |
| `npm run verify` | Tests + build + post-build checks (metadata, canonicals, duplicates, headings, noindex, internal links, JSON-LD, alt text, duplicate IDs, sitemap, robots, service worker, PWA assets) |

CI runs `check` and `verify` on every push and pull request.

## Manual QA before each release

Run `npm run preview` and test in Chrome and Firefox (and Safari/iOS if available), at 360 px, 768 px and 1280 px widths, in light and dark themes.

### Calculators

- [ ] 24-hour: edit hours/minutes, add/remove activities, exceed 24 h (warning, chart hidden, no negative remaining), exactly 24 h (success message), invalid minutes (row error, value not changed), edit → reload → restored automatically, remove → Undo, restore defaults → Undo, export CSV opens correctly in a spreadsheet, print.
- [ ] Schedule: overnight entry, overlapping entries listed and flagged in their rows, gaps listed, “+ Add” on a free period creates an activity that fills it, same start/end flagged, sort, save/save as copy/switch/delete schedules, export.
- [ ] Schedule — nothing lost: edit → reload → draft restored and the status line says whether it differs from the saved schedule; “Discard changes” returns to the saved version; remove, sort, template, blank and switching schedule can each be undone; typing after one of them disables Undo.
- [ ] Schedule — templates: each template loads without overlaps.
- [ ] Schedule — now marker: the red line and the “Now / Next” text match the device clock.
- [ ] Schedule — calendar: download the .ics for “Once”, “Every day” and “Monday to Friday” and import each into a calendar app; overnight activities end on the following day.
- [ ] Schedule — share link: open a copied link in a private window (the schedule appears, the `#plan=` part disappears from the address, nothing is stored until Save or an edit); a truncated link shows an error and leaves the current schedule alone.
- [ ] Clock format: with a 12-hour browser locale, schedule and sleep results show AM/PM; the 12h/24h switch changes them and is remembered.
- [ ] Sleep: each tab, keyboard arrow navigation between tabs, `#compare` link opens the right tab, invalid buffer shows error.
- [ ] Work day: night shift, break longer than shift error, overtime/below contract.
- [ ] Work week: day off disables inputs, remote disables commute, save/restore.
- [ ] Chores/exercise/personal: add custom activity, invalid values, totals, target bar (exercise), save/restore.
- [ ] Weekly exercise planner: vigorous counted double, strength days message.
- [ ] Footer "Delete my saved data" removes all saved items.

### Accessibility

- [ ] Navigate every calculator with keyboard only (Tab/Shift+Tab/Enter/Space/arrows); focus is always visible.
- [ ] Skip link works.
- [ ] Screen reader (NVDA/VoiceOver) announces labels, errors and status messages.
- [ ] Lighthouse Accessibility ≥ 95; axe DevTools shows no serious issues.
- [ ] Zoom to 200%: no content lost or overlapping.
- [ ] `prefers-reduced-motion` disables chart animation.

### SEO

- [ ] `npm run verify` passes.
- [ ] Spot-check 3 pages with the Rich Results Test.
- [ ] `/robots.txt` and `/sitemap-index.xml` use the production domain.
- [ ] Old URLs (`/time-allocation-calculator/`, `/daily-time-planner/`) return 301 on the server.
- [ ] A random URL returns status 404 with the custom page.

### PWA and offline

- [ ] Chrome DevTools → Application → Manifest: no errors, installable.
- [ ] Install the app; it opens standalone.
- [ ] DevTools → Network → Offline: core calculators load; an unvisited page shows the offline page.
- [ ] Deploy a change: the "new version available" toast appears; Reload activates it; old caches are removed (Application → Cache storage).
- [ ] Saved schedules survive updates and are not present in Cache storage.

### Privacy

- [ ] With ads/analytics disabled: DevTools → Network shows no third-party requests.
- [ ] With them enabled: no ad/analytics cookies before consent (Application → Cookies), Consent Mode defaults to denied.
- [ ] GA4 DebugView events contain only whitelisted parameters.

### Ads (when enabled)

- [ ] Ads never overlap or sit directly next to calculator buttons on mobile.
- [ ] No layout shift when ads load (Lighthouse CLS < 0.1).
- [ ] Ad density stays low on long pages.

## Performance testing

Targets (field data, 75th percentile): **LCP ≤ 2.5 s, INP < 200 ms, CLS < 0.1**. These are goals, not guarantees.

1. Lighthouse (Chrome DevTools → Lighthouse, mobile, incognito) on: `/`, `/24-hour-calculator/`, `/daily-schedule-planner/`, `/sleep-calculator/`, a guide. Run each 3 times and use the median.
2. PageSpeed Insights on the deployed URLs (lab + field data once there is traffic).
3. Search Console → Core Web Vitals after a few weeks of traffic.
4. If a metric regresses: check the Performance panel for long tasks, the Network panel for new third-party scripts, and unexpected layout shifts (Rendering → Layout shift regions).

Built-in optimisations: static HTML, system font stack (no web fonts), one small script per calculator, Chart.js tree-shaken and lazy-loaded on visibility, rAF-batched DOM updates, reserved space for results and ads, immutable caching for hashed assets, gzip via `.htaccess`.
