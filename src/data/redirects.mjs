// Central list of permanent redirects.
// Astro generates static meta-refresh pages for these; public/.htaccess mirrors them as real 301s on Apache/Hostinger.
// Keep both in sync when URLs change.
/** @type {Record<string, string>} */
export const redirects = {
  '/time-allocation-calculator': '/24-hour-calculator/',
  '/daily-time-planner': '/daily-schedule-planner/',
};
