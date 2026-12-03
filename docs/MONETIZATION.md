# Monetisation: AdSense and affiliates

DailyBalance is built to be usable and trustworthy with **no** ads or affiliate links. Both systems are present in the architecture but disabled/empty until you have real approvals.

## Google AdSense

### Ad positions

`<AdSlot position="…" />` (`src/components/AdSlot.astro`) is placed at:

| Position | Where |
| --- | --- |
| `below-intro` | After the calculator section on calculator pages; below the header on guides; after the hero calculator on the home page |
| `between-sections` | Between the instructions/examples and the FAQ on calculator pages; between sections on home and product guides |
| `in-article` | Available for use inside long MDX guides (import `AdSlot` in the `.mdx` file) |
| `end-of-content` | After the main content, before the footer |

Ads are never placed inside calculator forms or results, next to buttons, or in sticky/overlay positions. Each slot reserves `min-height` to avoid layout shift, is labelled "Advertisement", and hidden when printing.

### Enabling ads

1. Apply to AdSense once the site has its final domain, legal pages and enough useful content. Approval is not guaranteed.
2. After approval, in `src/data/site.ts`:
   - `ADS.client = 'ca-pub-XXXXXXXXXXXXXXXX'`
   - create display ad units in AdSense and paste their IDs into `ADS.slots`
   - `ADS.enabled = true`
3. Add `public/ads.txt` with the line AdSense gives you (e.g. `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0`).
4. Configure consent (below) **before** deploying.
5. Rebuild and deploy. The AdSense script loads `async` and only when enabled; the privacy and cookie policies automatically switch to their "ads enabled" text.

Do not use auto ads with aggressive settings; if you try auto ads, exclude calculator areas and keep density low.

### Consent in the EEA, UK and Switzerland (including Italy)

Google requires publishers serving ads to users in the EEA, UK and Switzerland to use a **Google-certified CMP integrated with the IAB Transparency & Consent Framework (TCF v2.2)**.

Simplest reliable option: **AdSense → Privacy & messaging → European regulations message** (Google's own certified CMP). It needs no extra code: once published in AdSense, the message is delivered by the AdSense script. Configure:

- Consent options: "Consent" and "Do not consent" with equal prominence (required by the Italian Garante's cookie guidelines — no pre-ticked boxes, closing the banner = no consent).
- A link to `/privacy-policy/` and `/cookie-policy/`.
- A persistent way to reopen choices (the CMP provides a "Privacy and cookie settings" link/button; place it in the footer if required by the CMP).

Alternatively use another Google-certified CMP (e.g. Cookiebot, Didomi, iubenda, Quantcast). Load its script in `BaseLayout.astro` before the AdSense and gtag scripts.

### Analytics and consent

If GA4 is enabled, `BaseLayout.astro` sets **Consent Mode v2 defaults to "denied"** for all storage types before loading gtag. The CMP must call `gtag('consent', 'update', …)` after the user chooses (Google's CMP and most certified CMPs do this automatically).

## Affiliate marketing

### Programmes to evaluate

| Network | Notes |
| --- | --- |
| Amazon Associates (amazon.it / .co.uk / .com…) | Separate programme per marketplace; requires qualifying sales within the first 180 days; the exact disclosure sentence is mandatory |
| Awin | Many European merchants; one-off deposit for publishers may apply |
| Impact | Larger brands (tech, wearables, furniture) |
| CJ Affiliate | Larger brands, US-centred but international |
| Direct merchant programmes | Often better terms for niche products |

Each network and merchant decides whether to accept a site; acceptance depends on country, traffic and content. Read each programme's terms (especially on price display, link cloaking and email use).

### Adding a product

1. Evaluate the product genuinely against the criteria on its product guide page.
2. Add an entry to `AFFILIATE_PRODUCTS` in `src/data/affiliates.ts` with the exact tracking URL, honest pros and cons, and `lastChecked`.
3. `section` must match a section title on the product page (e.g. `"Sleep masks"`).
4. Rebuild. The page automatically switches its notice to the affiliate disclosure, renders the card with `rel="sponsored noopener"`, and tracks clicks as `affiliate_click` (merchant id only).

Rules: no invented prices, ratings, reviews, stock levels or "best" claims without evidence; re-check links and details every few months; remove products you no longer recommend.
