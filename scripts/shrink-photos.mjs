#!/usr/bin/env node
/**
 * Shrinks photos uploaded through Pages CMS so the repo doesn't fill up with 4 MB phone
 * pictures. Runs in GitHub Actions after each upload (.github/workflows/shrink-photos.yml),
 * or by hand: node scripts/shrink-photos.mjs
 *
 * - Longest side at most 2400px (the site never shows photos larger than that)
 * - Rotated upright using the phone's orientation tag, then all metadata is removed,
 *   including GPS location
 * - A file is only replaced if the result is meaningfully smaller
 *
 * The site still makes its own small copies for each page at build time; this only keeps
 * the originals in the repo reasonable.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../src/assets/uploads');
const MAX = 2400;
const MIN_BYTES = 400 * 1024; // leave small files alone

let changed = 0;
for (const name of await readdir(DIR)) {
  const ext = path.extname(name).toLowerCase();
  if (!['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) continue;
  const file = path.join(DIR, name);
  const input = await readFile(file);
  const meta = await sharp(input).metadata();
  const tooBig = Math.max(meta.width ?? 0, meta.height ?? 0) > MAX;
  if (!tooBig && input.length < MIN_BYTES) continue;

  let img = sharp(input).rotate().resize({ width: MAX, height: MAX, fit: 'inside', withoutEnlargement: true });
  if (ext === '.png') img = img.png({ compressionLevel: 9, palette: !meta.hasAlpha ? false : undefined });
  else if (ext === '.webp') img = img.webp({ quality: 82 });
  else img = img.jpeg({ quality: 82, mozjpeg: true });
  const output = await img.toBuffer();

  if (output.length < input.length * 0.9 || tooBig) {
    await writeFile(file, output);
    changed++;
    console.log(`${name}: ${Math.round(input.length / 1024)} KB → ${Math.round(output.length / 1024)} KB`);
  }
}
console.log(changed ? `Shrank ${changed} photo(s).` : 'No photos needed shrinking.');
