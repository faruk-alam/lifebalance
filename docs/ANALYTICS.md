# Analytics and search performance

## Principles

- Measure to improve usefulness, not as a substitute for it.
- Never send activity names, times, durations, sleep data or any other entered values. `src/utils/analytics.ts` enforces a whitelist of event names and parameter keys, and only accepts short lowercase slug values (unit-tested).
- No analytics loads unless `ANALYTICS.ga4MeasurementId` is set, and storage stays denied until consent (Consent Mode v2).

## Google Analytics 4 setup

1. Create a GA4 property and a Web data stream for your domain. Copy the Measurement ID (`G-XXXXXXX`).
2. Set `ANALYTICS.ga4MeasurementId` in `src/data/site.ts`.
3. Set up a Google-certified CMP first (see [MONETIZATION.md](MONETIZATION.md)).
4. In GA4 **Admin → Data settings → Data retention**, choose the shortest period that meets your needs; disable Google signals unless you need it.
5. Register the custom dimensions below (**Admin → Custom definitions**, event-scoped).

## Events

| Event | Parameters | Fired when |
| --- | --- | --- |
| `calculator_used` | `calculator` | First input in a calculator per page view |
| `schedule_created` | `calculator` | New blank schedule or added activity in the schedule planner |
| `schedule_saved` | `calculator` | "Save on this device" succeeds in the schedule planner; first automatic save per page view in the 24-hour calculator |
| `export` | `calculator`, `format` | CSV export (`csv`), calendar file (`ics`) or share link copied (`link`) |
| `pwa_install` | — | Browser reports the app was installed |
| `affiliate_click` | `merchant` | Click on an affiliate product link |

Mark `affiliate_click` as a key event if useful. Affiliate *conversions* must come from each network's dashboard; do not add third-party conversion pixels without consent and a policy review.

## Google Search Console

See [DEPLOYMENT.md](DEPLOYMENT.md#6-google-search-console) for verification and sitemap submission. Optionally link Search Console to GA4 (**Admin → Product links**).

## Measurement plan (monthly dashboard)

| Area | Metric | Source |
| --- | --- | --- |
| Visibility | Organic impressions, clicks, CTR, average position | Search Console → Performance |
| Demand | Top queries and pages; queries with high impressions but low CTR (title/description candidates) | Search Console |
| Coverage | Indexed vs not-indexed pages and reasons | Search Console → Pages |
| Experience | Core Web Vitals (LCP, INP, CLS) for mobile and desktop | Search Console → Core Web Vitals; PageSpeed Insights |
| Engagement | Engaged sessions, engagement rate, returning users | GA4 → Reports → Engagement / Retention |
| Usefulness | `calculator_used`, `schedule_saved`, `export` per calculator | GA4 → Events / Explorations |
| App | `pwa_install` | GA4 |
| Revenue | Page RPM, impressions, viewability, invalid-traffic notices | AdSense reports |
| Affiliate | Clicks (`affiliate_click`) vs network-reported conversions | GA4 + network dashboards |

Use Looker Studio with the Search Console, GA4 and AdSense connectors to combine these into one report. Review monthly; change one thing at a time (e.g. a title) and note the date so its effect can be judged.
