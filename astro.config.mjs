// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// TODO(school): change to the final address once the domain decision is made.
const SITE = process.env.SITE_URL ?? 'https://school.stmaryakron.com';

export default defineConfig({
  site: SITE,
  output: 'static',
  trailingSlash: 'ignore',
  integrations: [sitemap()],
  image: {
    // Staff upload phone photos; resize them at build time.
    layout: 'constrained',
  },
});
