/**
 * Central site configuration. Edit values here instead of inside components.
 * Never put secrets here — everything in this file ships to the browser.
 */
export const SITE = {
  name: 'DailyBalance',
  tagline: 'Plan Your 24 Hours. Balance Your Life.',
  description:
    'Free 24-hour planner and time calculators. Allocate your day, build a daily schedule, and calculate sleep, work, chores and exercise time — privately in your browser.',
  locale: 'en',
  ogLocale: 'en_GB',
  /** TODO before launch: replace with a real, monitored address. */
  contactEmail: 'hello@dailybalance.example',
  /** Legal entity or person responsible for the site, shown on legal pages. TODO before launch. */
  operator: 'DailyBalance',
  defaultOgImage: '/images/og-default.png',
  themeColor: '#0f766e',
  /** Date legal pages were last reviewed (YYYY-MM-DD). */
  legalUpdated: '2026-12-03',
} as const;

/**
 * Google AdSense. Keep `enabled: false` until the site is approved and a Google-certified CMP
 * (e.g. AdSense "Privacy & messaging") is configured for EEA/UK/CH visitors.
 */
export const ADS = {
  enabled: false,
  /** Publisher ID, e.g. "ca-pub-0000000000000000". Provided by AdSense after approval. */
  client: '',
  /** Ad unit slot IDs created in the AdSense dashboard. Empty slots render nothing. */
  slots: {
    'below-intro': '',
    'between-sections': '',
    'in-article': '',
    'end-of-content': '',
  },
  /** Shows dashed outlines where ads would go, in `astro dev` only. Never rendered in production builds. */
  showOutlinesInDev: true,
} as const;

export type AdPosition = keyof typeof ADS.slots;

/** Google Analytics 4. Leave empty to load no analytics at all. */
export const ANALYTICS = {
  ga4MeasurementId: '',
} as const;

/** Google Search Console HTML-tag verification token (content attribute only). Optional if you verify via DNS. */
export const SEARCH_CONSOLE = {
  verificationToken: '',
} as const;
