// Rewrites root-relative URLs in dist/ so the site works from a subfolder,
// e.g. GitHub Pages without a custom domain: node scripts/rebase-dist.mjs /st-marys-web
// Only the GitHub Pages workflow runs this; Cloudflare serves the site from the root.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const base = (process.argv[2] ?? '').replace(/\/+$/, '');
if (!base.startsWith('/')) {
  console.error('Usage: node scripts/rebase-dist.mjs /base-path');
  process.exit(1);
}

const DIST = path.join(import.meta.dirname, '..', 'dist');
// "/foo" but not "//cdn.example.com/foo"
const prefix = (url) => (url.startsWith('/') && !url.startsWith('//') ? base + url : url);

function rewrite(text) {
  return text
    .replace(/\b(href|src|action|poster)="([^"]*)"/g, (_, attr, url) => `${attr}="${prefix(url)}"`)
    .replace(/\bsrcset="([^"]*)"/g, (_, set) =>
      `srcset="${set.split(',').map((c) => c.replace(/^(\s*)(\S+)/, (_, ws, url) => ws + prefix(url))).join(',')}"`,
    )
    .replace(/url\((["']?)(\/[^)"']*)\1\)/g, (_, q, url) => `url(${q}${prefix(url)}${q})`);
}

let count = 0;
for (const entry of await readdir(DIST, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !/\.(html|css)$/.test(entry.name)) continue;
  const file = path.join(entry.parentPath, entry.name);
  const before = await readFile(file, 'utf8');
  const after = rewrite(before);
  if (after !== before) {
    await writeFile(file, after);
    count++;
  }
}
console.log(`Rebased ${count} files under ${base}/`);
