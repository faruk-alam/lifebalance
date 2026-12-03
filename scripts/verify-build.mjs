/**
 * Post-build quality gate. Run with `npm run verify` (or `node scripts/verify-build.mjs` after a build).
 * Checks every generated page for SEO essentials, broken internal links, duplicate metadata,
 * structured-data validity, accessibility basics, sitemap/robots correctness and service-worker finalisation.
 * Exits with code 1 on errors; warnings are printed but do not fail the build.
 */
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const NON_INDEXABLE = new Set(['/404.html', '/offline/']);
const errors = [];
const warnings = [];
const err = (page, msg) => errors.push(`${page}: ${msg}`);
const warn = (page, msg) => warnings.push(`${page}: ${msg}`);

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

async function exists(p) {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const attr = (tag, name) => {
  const m = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(tag);
  return m ? decode(m[1] ?? m[2] ?? '') : null;
};
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, 'gi')) ?? [];

const files = await walk(dist);
const htmlFiles = files.filter((f) => f.endsWith('.html'));
const routeOf = (file) => {
  const rel = '/' + relative(dist, file).split(sep).join('/');
  return rel.endsWith('/index.html') ? rel.slice(0, -'index.html'.length) : rel;
};

const robots = await readFile(join(dist, 'robots.txt'), 'utf8').catch(() => null);
const siteMatch = robots && /Sitemap:\s*(\S+)/i.exec(robots);
if (!robots) err('robots.txt', 'missing');
else if (!siteMatch) err('robots.txt', 'missing Sitemap line');
else if (/Disallow:\s*\/\s*$/m.test(robots)) err('robots.txt', 'disallows the whole site');
const origin = siteMatch ? new URL(siteMatch[1]).origin : null;
const base = siteMatch ? new URL('.', siteMatch[1]).pathname : '/';
const publicRoute = (route) => base.replace(/\/$/, '') + route;
const localRoute = (route) => route.startsWith(base) ? '/' + route.slice(base.length) : null;
if (origin?.includes('.example')) warn('config', `SITE_URL is still the placeholder (${origin}). Set SITE_URL before deploying.`);

const seen = { title: new Map(), description: new Map(), canonical: new Map() };
const indexable = new Set();
const redirects = new Set();

for (const file of htmlFiles) {
  const route = routeOf(file);
  const html = await readFile(file, 'utf8');

  if (/<meta[^>]+http-equiv=["']refresh["']/i.test(html)) {
    redirects.add(route);
    const refresh = tags(html, 'meta').find((tag) => /http-equiv=["']refresh["']/i.test(tag));
    const target = refresh && /url=(.+)$/i.exec(attr(refresh, 'content') ?? '')?.[1];
    if (!target || localRoute(new URL(target, origin ?? 'https://local.invalid').pathname) === null) {
      err(route, `redirect outside deployment base: ${target ?? 'missing target'}`);
    }
    continue;
  }

  const title = decode(/<title>([^<]*)<\/title>/i.exec(html)?.[1]?.trim() ?? '');
  const description = attr(tags(html, 'meta').find((t) => /name=["']description["']/i.test(t)) ?? '', 'content');
  const canonical = attr(tags(html, 'link').find((t) => /rel=["']canonical["']/i.test(t)) ?? '', 'href');
  const robotsMeta = attr(tags(html, 'meta').find((t) => /name=["']robots["']/i.test(t)) ?? '', 'content') ?? '';
  const h1Count = tags(html, 'h1').length;
  const isIndexable = !NON_INDEXABLE.has(route);

  if (!title) err(route, 'missing <title>');
  else if (title.length > 70) warn(route, `title is ${title.length} characters (aim for ≤ 70)`);
  if (!description) err(route, 'missing meta description');
  else if (description.length < 70 || description.length > 170) warn(route, `meta description is ${description.length} characters (aim for 70–170)`);
  if (h1Count !== 1) err(route, `expected exactly one <h1>, found ${h1Count}`);
  if (!/<html[^>]+lang=/i.test(html)) err(route, 'missing <html lang>');

  if (isIndexable) {
    indexable.add(route);
    if (/noindex/i.test(robotsMeta)) err(route, 'indexable page has noindex');
    if (!canonical) err(route, 'missing canonical URL');
    else {
      const expected = origin ? new URL(publicRoute(route), origin).href : null;
      if (expected && canonical !== expected) err(route, `canonical ${canonical} ≠ ${expected}`);
    }
    for (const [key, value] of [['title', title], ['description', description], ['canonical', canonical]]) {
      if (!value) continue;
      const other = seen[key].get(value);
      if (other) err(route, `duplicate ${key} (also on ${other})`);
      else seen[key].set(value, route);
    }
    for (const prop of ['og:title', 'og:description', 'og:url', 'og:image']) {
      if (!tags(html, 'meta').some((t) => attr(t, 'property') === prop)) err(route, `missing ${prop}`);
    }
  } else if (!/noindex/i.test(robotsMeta)) {
    err(route, 'non-indexable page lacks noindex');
  }

  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      JSON.parse(m[1]);
    } catch {
      err(route, 'invalid JSON-LD');
    }
  }
  if (/aggregateRating|"Review"/.test(html)) err(route, 'contains review/rating structured data — only allowed for genuine reviews');

  for (const img of tags(html, 'img')) if (attr(img, 'alt') === null) err(route, `image without alt: ${img.slice(0, 80)}`);

  const ids = [...html.replace(/<template[\s\S]*?<\/template>/g, '').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dupes.length) err(route, `duplicate id(s): ${[...new Set(dupes)].join(', ')}`);

  for (const a of tags(html, 'a')) {
    const href = attr(a, 'href');
    if (!href || href.startsWith('#') || /^(mailto|tel|javascript):/i.test(href)) continue;
    let url;
    try {
      url = new URL(href, new URL(publicRoute(route), origin ?? 'https://local.invalid'));
    } catch {
      err(route, `unparseable link ${href}`);
      continue;
    }
    const internal = href.startsWith('/') || (origin && url.origin === origin);
    if (!internal) {
      if (/rel=["'][^"']*sponsored/i.test(a) === false && /data-affiliate/.test(a)) err(route, `affiliate link without rel="sponsored": ${href}`);
      continue;
    }
    const p = localRoute(decodeURIComponent(url.pathname));
    if (p === null) {
      err(route, `internal link outside deployment base → ${href}`);
      continue;
    }
    const target = p.endsWith('/') ? join(dist, p, 'index.html') : join(dist, p);
    if (!(await exists(target))) err(route, `broken internal link → ${href}`);
    else if (!p.endsWith('/') && !/\.[a-z0-9]+$/i.test(p)) warn(route, `link without trailing slash → ${href}`);
  }
}

// Sitemap
const sitemapIndex = await readFile(join(dist, 'sitemap-index.xml'), 'utf8').catch(() => null);
if (!sitemapIndex) err('sitemap', 'sitemap-index.xml missing');
else {
  const parts = [...sitemapIndex.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  const urls = new Set();
  for (const part of parts) {
    const localPart = localRoute(part);
    if (localPart === null) {
      err('sitemap', `sitemap outside deployment base: ${part}`);
      continue;
    }
    const xml = await readFile(join(dist, localPart), 'utf8');
    for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) urls.add(new URL(m[1]).pathname);
  }
  for (const route of indexable) if (!urls.has(publicRoute(route))) err('sitemap', `missing ${route}`);
  for (const url of urls) {
    const route = localRoute(url);
    if (!route || !indexable.has(route)) err('sitemap', `contains non-indexable or redirected URL ${url}`);
  }
}

// Service worker
const sw = await readFile(join(dist, 'sw.js'), 'utf8').catch(() => null);
if (!sw) err('sw.js', 'missing');
else if (sw.includes('__BUILD_VERSION__') || sw.includes('__PRECACHE_URLS__')) err('sw.js', 'placeholders were not replaced');
else {
  const precache = /const PRECACHE_URLS = (\[[^\n]*\]);/.exec(sw);
  if (!precache) err('sw.js', 'precache manifest missing');
  else {
    const urls = JSON.parse(precache[1]);
    for (const url of urls) {
      if (localRoute(new URL(url, origin ?? 'https://local.invalid').pathname) === null) {
        err('sw.js', `precache URL outside deployment base: ${url}`);
      }
    }
  }
}
const manifestText = await readFile(join(dist, 'manifest.webmanifest'), 'utf8').catch(() => null);
if (manifestText) {
  const manifest = JSON.parse(manifestText);
  if (manifest.scope !== base) err('manifest', `scope ${manifest.scope} does not match ${base}`);
  const manifestUrls = [manifest.id, manifest.start_url, ...manifest.icons.map((icon) => icon.src),
    ...manifest.shortcuts.flatMap((shortcut) => [shortcut.url, ...shortcut.icons.map((icon) => icon.src)])];
  for (const url of manifestUrls) {
    if (localRoute(new URL(url, origin ?? 'https://local.invalid').pathname) === null) {
      err('manifest', `URL outside deployment base: ${url}`);
    }
  }
}
for (const f of ['manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', '404.html', '.htaccess']) {
  if (!(await exists(join(dist, f)))) err('assets', `missing ${f}`);
}

// Configuration reminders
const site = await readFile(new URL('../src/data/site.ts', import.meta.url), 'utf8');
if (/contactEmail:\s*'[^']*\.example'/.test(site)) warn('config', 'SITE.contactEmail is still a placeholder.');

console.log(`Checked ${htmlFiles.length - redirects.size} pages (${indexable.size} indexable, ${redirects.size} redirects).`);
for (const w of warnings) console.warn(`⚠ ${w}`);
for (const e of errors) console.error(`✖ ${e}`);
if (errors.length) {
  console.error(`\n${errors.length} error(s).`);
  process.exit(1);
}
console.log(`✔ No errors${warnings.length ? ` (${warnings.length} warning(s))` : ''}.`);
