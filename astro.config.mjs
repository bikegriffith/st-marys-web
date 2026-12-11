// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// TODO(school): change to the final address once the domain decision is made.
const SITE = process.env.SITE_URL || 'https://school.stmaryakron.com';

const font = (/** @type {string} */ file) => `./src/assets/fonts/${file}.woff2`;

export default defineConfig({
  site: SITE,
  output: 'static',
  trailingSlash: 'ignore',
  // Listen on the local network too, so the dev server can be opened from a phone.
  // '.ts.net' allows Tailscale MagicDNS names (e.g. my-mac.tailnet.ts.net).
  server: { host: true, allowedHosts: ['.ts.net'] },
  integrations: [sitemap()],
  image: {
    // Staff upload phone photos to Sanity; Astro downloads and resizes them at build time.
    layout: 'constrained',
    remotePatterns: [{ protocol: 'https', hostname: 'cdn.sanity.io' }],
  },
  // Self-hosted fonts. Astro inlines the @font-face rules, preloads the files we ask for,
  // and generates size-matched fallback fonts so text doesn't jump when the real font arrives.
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Cormorant Garamond',
      cssVariable: '--font-serif',
      fallbacks: ['Georgia', 'serif'],
      options: {
        variants: [
          { src: [font('cormorant-garamond-latin-500-normal')], weight: 500, style: 'normal' },
          { src: [font('cormorant-garamond-latin-600-normal')], weight: 600, style: 'normal' },
          { src: [font('cormorant-garamond-latin-500-italic')], weight: 500, style: 'italic' },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Source Sans 3',
      cssVariable: '--font-sans',
      fallbacks: ['Arial', 'sans-serif'],
      options: {
        variants: [
          { src: [font('source-sans-3-latin-400-normal')], weight: 400, style: 'normal' },
          { src: [font('source-sans-3-latin-500-normal')], weight: 500, style: 'normal' },
          { src: [font('source-sans-3-latin-600-normal')], weight: 600, style: 'normal' },
        ],
      },
    },
  ],
});
