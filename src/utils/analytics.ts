/**
 * Privacy-safe analytics helper.
 * Only whitelisted event names and coarse, non-personal parameters are forwarded.
 * Activity names, durations, sleep times and any other user-entered values are never sent.
 */
export const ALLOWED_EVENTS = [
  'calculator_used',
  'schedule_created',
  'schedule_saved',
  'export',
  'pwa_install',
  'affiliate_click',
] as const;

export type AnalyticsEvent = (typeof ALLOWED_EVENTS)[number];

const ALLOWED_PARAMS = ['calculator', 'format', 'merchant', 'category'] as const;
type AllowedParam = (typeof ALLOWED_PARAMS)[number];
export type AnalyticsParams = Partial<Record<AllowedParam, string>>;

const SAFE_VALUE = /^[a-z0-9_-]{1,40}$/;

export function sanitizeAnalyticsParams(params: Record<string, unknown>): AnalyticsParams {
  const clean: AnalyticsParams = {};
  for (const key of ALLOWED_PARAMS) {
    const value = params[key];
    if (typeof value === 'string' && SAFE_VALUE.test(value)) clean[key] = value;
  }
  return clean;
}

type Gtag = (command: 'event', name: string, params: Record<string, string>) => void;

export function track(event: AnalyticsEvent, params: Record<string, unknown> = {}): void {
  if (typeof window === 'undefined') return;
  if (!(ALLOWED_EVENTS as readonly string[]).includes(event)) return;
  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  // gtag only exists when analytics is enabled in site config; Consent Mode decides what is stored.
  if (typeof gtag === 'function') gtag('event', event, sanitizeAnalyticsParams(params));
}
