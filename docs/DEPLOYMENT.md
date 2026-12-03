# Deployment and maintenance

DailyBalance builds to plain static files in `dist/`. These instructions cover GitHub Pages and Hostinger shared hosting. No VPS or always-running Node.js process is required.

## 1. Local development in VS Code

1. Install Node.js 22.23+ (LTS 24 recommended) and VS Code.
2. Open the project folder and accept the recommended extensions (Astro, Tailwind CSS IntelliSense, Vitest).
3. `npm install`
4. `npm run dev` and open http://localhost:4321. Changes reload automatically. In dev, disabled ad positions are shown as dashed outlines; they never appear in production builds.
5. `npm test` runs calculation tests; `npm run check` runs type checks.

## 2. Production build and preview

```bash
npm run verify     # tests + build + SEO/link/PWA verification
npm run preview    # serve dist/ at http://localhost:4321 (service worker active)
```

`verify` must finish with **No errors**. Warnings about the placeholder `SITE_URL` or contact email are reminders to fix before launch.

## 3. GitHub repository

```bash
git init
git add .
git commit -m "Initial DailyBalance site"
git branch -M master
git remote add origin https://github.com/<you>/dailybalance.git
git push -u origin master
```

- `.github/workflows/ci.yml` runs type checks, tests, build and verification on every push and pull request.
- In **Settings → Secrets and variables → Actions → Variables**, add `SITE_URL` (e.g. `https://www.dailybalance.com`).
- Never commit `.env`, FTP passwords or API keys. Use repository secrets.

## 4. GitHub Pages deployment

In repository **Settings → Pages**, select **GitHub Actions** as the source. Push to `master` or run **Actions → Deploy to GitHub Pages** manually. The workflow builds with `SITE_URL=https://faruk-alam.github.io` and `BASE_PATH=/lifebalance/`, verifies the result, and deploys to `https://faruk-alam.github.io/lifebalance/`. Change both values in the workflow if the repository or deployment URL changes.

The contact email is still a placeholder; replace it in `src/data/site.ts` before announcing the site.

## 5. Hostinger deployment

### Option A — GitHub Actions (recommended)

1. In hPanel → **Files → FTP Accounts**, note the FTP host, username and password (or create a dedicated FTP account limited to `public_html`).
2. In GitHub → **Settings → Secrets → Actions**, add `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD`.
3. Run **Actions → Deploy to Hostinger → Run workflow**. It builds, verifies and uploads `dist/` to `public_html/`.
4. When you trust the pipeline, enable the `push` trigger in `.github/workflows/deploy-hostinger.yml`.

### Option B — Manual upload

1. `npm run verify`
2. In hPanel → **File Manager**, open `public_html/`, upload the *contents* of `dist/` (including the hidden `.htaccess`). Replace existing files.

`public/.htaccess` (copied into `dist/`) provides HTTPS redirect, trailing-slash normalisation, 301 redirects, the 404 page, compression, caching (`/_astro/` immutable, HTML and `sw.js` always revalidated) and security headers.

## 6. Domain and HTTPS

1. Point the domain to Hostinger (nameservers, or A/CNAME records shown in hPanel → **Domains**).
2. hPanel → **Security → SSL**: install the free SSL certificate.
3. Choose `www` or the bare domain as canonical, set it as `SITE_URL`, and uncomment the matching host redirect in `.htaccess`.
4. After HTTPS works everywhere, consider enabling the commented HSTS header.
5. Rebuild and redeploy so canonical URLs and the sitemap use the final origin.

## 7. Google Search Console

1. Add a **Domain property** (DNS TXT verification — recommended) or a **URL-prefix property**. For the HTML-tag method, put the token in `SEARCH_CONSOLE.verificationToken` in `src/data/site.ts`, rebuild and deploy.
2. Submit `https://<your-domain>/sitemap-index.xml` under **Sitemaps**.
3. Use **URL Inspection** on the homepage and a few calculators; request indexing.
4. Check **Pages** and **Core Web Vitals** reports weekly for the first month.

## 8. Updating content

- **New guide:** see [CONTENT.md](CONTENT.md). Commit → push → deploy.
- **Calculator page text:** edit the page in `src/pages/`. Keep title/description unique (the verifier checks this).
- **Changing a URL:** add the old → new mapping to `src/data/redirects.mjs` **and** a `RewriteRule` in `public/.htaccess`, update internal links, then deploy. Never reuse an old URL for different content.

## 9. Maintaining dependencies

Monthly:

```bash
npm outdated
npm update            # minor/patch updates
npm audit
npm run verify
```

For major upgrades (Astro, Tailwind, Vitest), read the release notes, upgrade one package at a time on a branch, and run `npm run verify` plus the manual QA checklist.

## 10. Backups

- GitHub is the source of truth for code and content. Keep it private or public as you prefer, but always pushed.
- `dist/` can always be regenerated; you do not need to back up the server copy.
- Hostinger's automatic backups cover the hosting account; download one after major changes.
- Users' saved schedules are on their own devices only — remind users they can export CSV files.

## 11. Simple maintenance workflow (VS Code + Copilot)

1. `git pull`
2. Create a branch: `git checkout -b update-<topic>`
3. Make the change (ask Copilot to follow existing patterns in `src/utils/`, `src/components/calculators/` and `docs/`).
4. `npm run verify` — fix any errors.
5. `npm run preview` — check the changed pages on mobile and desktop widths.
6. Commit, push, open a pull request; CI must pass.
7. Merge and run the deploy workflow.
