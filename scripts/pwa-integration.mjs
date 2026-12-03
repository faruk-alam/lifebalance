import { createHash } from 'node:crypto';
import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Pages available offline after the service worker installs. Personal data is never cached (it lives in localStorage). */
const PRECACHE_PAGES = [
  '/',
  '/offline/',
  '/24-hour-calculator/',
  '/daily-schedule-planner/',
  '/sleep-calculator/',
  '/working-hours-calculator/',
  '/weekly-working-hours-calculator/',
  '/household-chores-calculator/',
  '/exercise-time-calculator/',
  '/weekly-exercise-calculator/',
  '/personal-time-calculator/',
];

const STATIC_ASSETS = ['/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png', '/icons/icon-512.png'];

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

/**
 * Astro integration that finalises dist/sw.js after the build:
 * - stamps a content-derived version so every deploy activates a fresh cache and old caches are deleted;
 * - lists the hashed JS/CSS bundles so core calculators work offline.
 * @returns {import('astro').AstroIntegration}
 */
export function pwaManifestIntegration() {
  let base = '/';
  return {
    name: 'dailybalance-pwa',
    hooks: {
      'astro:config:done': ({ config }) => {
        base = config.base.replace(/\/$/, '') + '/';
      },
      'astro:build:done': async ({ dir, logger }) => {
        const distDir = fileURLToPath(dir);
        const swPath = join(distDir, 'sw.js');
        try {
          await stat(swPath);
        } catch {
          logger.warn('sw.js not found in build output; skipping service worker finalisation.');
          return;
        }

        const manifestPath = join(distDir, 'manifest.webmanifest');
        const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
        const prefix = (url) => base + url.replace(/^\//, '');
        manifest.id = prefix(manifest.id);
        manifest.start_url = prefix(manifest.start_url);
        manifest.scope = prefix(manifest.scope);
        for (const icon of manifest.icons) icon.src = prefix(icon.src);
        for (const shortcut of manifest.shortcuts) {
          shortcut.url = prefix(shortcut.url);
          for (const icon of shortcut.icons) icon.src = prefix(icon.src);
        }
        await writeFile(manifestPath, JSON.stringify(manifest, null, 2));

        const files = await walk(distDir);
        const bundles = files
          .map((f) => '/' + relative(distDir, f).split(sep).join('/'))
          .filter((p) => p.startsWith('/_astro/') && /\.(js|css)$/.test(p))
          .sort();

        const hash = createHash('sha256');
        for (const file of files.filter((f) => /\.(html|js|css|webmanifest)$/.test(f) && !f.endsWith('sw.js')).sort()) {
          hash.update(await readFile(file));
        }
        const version = hash.digest('hex').slice(0, 12);
        const precache = [...PRECACHE_PAGES, ...STATIC_ASSETS, ...bundles].map(prefix);

        const source = await readFile(swPath, 'utf8');
        const output = source
          .replace("'__BUILD_VERSION__'", JSON.stringify(version))
          .replace("'__PRECACHE_URLS__'", JSON.stringify(precache));
        await writeFile(swPath, output);
        logger.info(`Service worker version ${version} with ${precache.length} precached URLs.`);
      },
    },
  };
}
