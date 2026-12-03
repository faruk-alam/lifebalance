# Content workflow

## Adding a guide

1. Pick the topic folder in `src/content/guides/`: `planning/`, `sleep/`, `productivity/`, `household/` or `fitness/`.
2. Create `your-article-slug.md` (or `.mdx` if you need components). The file name becomes the URL: `/guides/your-article-slug/`.
3. Copy the template below. The schema in `src/content.config.ts` validates the frontmatter at build time.
4. Write, then run `npm run dev` and open the page.
5. Have a human editor review facts, sources and tone. Set `reviewed` to the review date.
6. `npm run verify`, commit, push, deploy.

To keep an article unpublished while working on it, set `draft: true`.

### Template

```markdown
---
title: How to … (≤ 70 characters)
description: One or two sentences, 70–170 characters, saying what the reader will learn or be able to do.
category: planning   # planning | sleep | productivity | household | fitness
published: 2026-12-01
updated: 2026-12-15      # optional — set when content changes meaningfully
reviewed: 2026-12-15     # optional — date a human checked accuracy
relatedTools:
  - /24-hour-calculator/
  - /daily-schedule-planner/
draft: false
---

Opening paragraph: the problem and what this guide offers.

## First step or main idea

Practical explanation with a concrete example.

## Worked example

| Activity | Time |
| --- | --- |
| … | … |

## Key points

- …
```

### Writing standards

- Original, practical and specific — include worked examples with correct arithmetic (check with the calculators).
- Cite authoritative sources (WHO, CDC, national health services, peer-reviewed consensus statements, official legal texts) for every health, legal or statistical claim, with a link.
- Clearly separate evidence ("WHO recommends…") from planning advice ("A useful approach is…").
- No medical diagnosis or treatment advice; suggest consulting a professional where appropriate.
- Do not mass-generate articles. Publish fewer, better pieces; AI drafts must be fact-checked and edited by a person.
- Link to 2–3 relevant calculators and, where useful, other guides.

### Suggested next article

"How to Build a Balanced Daily Routine" (planning) is listed in the content plan but not yet written.

## Adding a calculator page

1. Put new calculation logic in `src/utils/` as pure functions and add tests in `tests/`.
2. Build the UI in `src/components/calculators/`, following an existing component (server-rendered defaults + `<script>` that uses `src/scripts/dom.ts` helpers and `textContent` only).
3. Create the page in `src/pages/` using `CalculatorLayout` with: unique title/description, `h1`, `lead`, breadcrumbs, `how-to`, `examples` and optional `details` slots, FAQs and related tools.
4. Add the tool to `CALCULATORS` (and optionally `PRIMARY_NAV`/`FOOTER_GROUPS`) in `src/data/navigation.ts`.
5. Optionally add it to `PRECACHE_PAGES` in `scripts/pwa-integration.mjs`.
6. Follow the checklist in [SEO.md](SEO.md) and run `npm run verify`.
