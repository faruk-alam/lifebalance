import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const guides = defineCollection({
  // Guides live in topic folders (sleep/, productivity/…) but get flat URLs: /guides/<file-name>/
  loader: glob({
    pattern: '**/*.{md,mdx}',
    base: './src/content/guides',
    generateId: ({ entry }) => entry.split('/').pop()!.replace(/\.mdx?$/, ''),
  }),
  schema: z.object({
    title: z.string().max(70),
    description: z.string().min(70).max(170),
    category: z.enum(['sleep', 'productivity', 'household', 'fitness', 'planning']),
    published: z.coerce.date(),
    updated: z.coerce.date().optional(),
    /** Date a human editor last reviewed the article for accuracy. */
    reviewed: z.coerce.date().optional(),
    author: z.string().default('DailyBalance Editorial Team'),
    relatedTools: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { guides };
