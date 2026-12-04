// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// TODO(school): change to the final address once the domain decision is made.
const SITE = process.env.SITE_URL ?? 'https://school.stmaryakron.com';

export default defineConfig({
  site: SITE,
  output: 'static',
  trailingSlash: 'ignore',
  // Listen on the local network too, so the dev server can be opened from a phone.
  // '.ts.net' allows Tailscale MagicDNS names (e.g. my-mac.tailnet.ts.net).
  server: { host: true, allowedHosts: ['.ts.net'] },
  integrations: [sitemap()],
  image: {
    // Staff upload phone photos; resize them at build time.
    layout: 'constrained',
  },
});
