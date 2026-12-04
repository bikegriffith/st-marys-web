// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// TODO(school): change to the final address once the domain decision is made.
const SITE = process.env.SITE_URL ?? 'https://school.stmaryakron.com';

export default defineConfig({
  site: SITE,
  output: 'static',
  trailingSlash: 'ignore',
  // Listen on the local network too, so the dev server can be opened from a phone on the same Wi-Fi.
  server: { host: true },
  integrations: [sitemap()],
  image: {
    // Staff upload phone photos; resize them at build time.
    layout: 'constrained',
  },
});
