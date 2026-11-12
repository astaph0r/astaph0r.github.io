import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * Case studies: one Markdown file per project in src/content/projects.
 * The file name is the slug -> /work/<slug> (page added in phase 4).
 */
const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      summary: z.string(),
      category: z.string(),
      year: z.number().int(),
      role: z.string().optional(),
      stack: z.array(z.string()).default([]),
      // Local image next to the .md (./cover.png), optimized by astro:assets.
      // Leave out until a real screenshot exists: the page shows a typographic panel instead.
      cover: image().optional(),
      coverAlt: z.string().default(''),
      links: z
        .object({
          live: z.string().url().optional(),
          repo: z.string().url().optional(),
        })
        .default({}),
      featured: z.boolean().default(true),
      order: z.number().default(0), // lower = earlier on the home page
      draft: z.boolean().default(false),
    }),
});

export const collections = { projects };
