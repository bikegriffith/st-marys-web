import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const news = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/news' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      tag: z.enum(['Faith', 'Academics', 'Community', 'Athletics', 'Announcements']),
      image: image(),
      imageAlt: z.string().min(1, 'Describe the photo for people using screen readers'),
      summary: z.string().max(160),
      draft: z.boolean().default(false),
    }),
});

const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      eyebrow: z.string().optional(),
      summary: z.string(),
      heroImage: image().optional(),
      heroImageAlt: z.string().optional(),
      order: z.number().default(100),
    }),
});

const staff = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/staff' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      role: z.string(),
      group: z.enum(['Administration', 'Teachers', 'Support staff']).default('Teachers'),
      photo: image().optional(),
      photoAlt: z.string().optional(),
      email: z.email().optional(),
      order: z.number().default(100),
    }),
});

export const collections = { news, pages, staff };
