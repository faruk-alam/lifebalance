// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { loadEnv } from 'vite';
import { pwaManifestIntegration } from './scripts/pwa-integration.mjs';
import { redirects } from './src/data/redirects.mjs';

// Set SITE_URL in your environment (or .env) to the final production origin, e.g. https://www.dailybalance.com
const env = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');
const SITE_URL = env.SITE_URL || 'https://www.dailybalance.example';
const BASE_PATH = (env.BASE_PATH || '/').replace(/\/$/, '');

const NON_INDEXABLE = ['/404', '/offline/'];

export default defineConfig({
  site: SITE_URL,
  base: BASE_PATH || '/',
  trailingSlash: 'always',
  // Astro's compressor drops line-break whitespace before inline elements ("our<a>link</a>"), so keep source whitespace.
  compressHTML: false,
  build: {
    format: 'directory',
  },
  redirects: Object.fromEntries(Object.entries(redirects).map(([from, to]) => [from, `${BASE_PATH}${to}`])),
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => !NON_INDEXABLE.some((path) => page.includes(path)),
    }),
    pwaManifestIntegration(),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
