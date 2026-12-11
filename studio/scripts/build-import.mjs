#!/usr/bin/env node
/**
 * One-time move of the website's content from the repo into Sanity.
 *
 * Reads the Markdown, JSON, photos and files the site used before Sanity (now in ../../migration/)
 * and writes ../../migration/sanity-import.ndjson, which `sanity dataset import` uploads,
 * photos and files included. Run it with `npm run import-content` from the studio folder.
 *
 * Document IDs are fixed (e.g. "news-2026-03-27-stations-of-the-cross"), and the import uses
 * --missing, so running it again never overwrites anything edited in Sanity since.
 */
import { readFile, readdir, writeFile, stat } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { parse as parseYaml } from 'yaml';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../migration');
const CONTENT = path.join(ROOT, 'content');
const UPLOADS = path.join(ROOT, 'uploads');
const DOCS = path.join(ROOT, 'docs');
const OUT = path.join(ROOT, 'sanity-import.ndjson');

const key = () => randomBytes(6).toString('hex');
const docs = [];
const problems = [];

// ---------- Helpers ----------

async function exists(p) {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

/** "@uploads/photo.jpg" → an image the importer uploads from disk. */
async function image(ref, alt) {
  if (!ref) return undefined;
  const file = path.join(UPLOADS, path.basename(ref));
  if (!(await exists(file))) {
    problems.push(`Missing photo ${ref}`);
    return undefined;
  }
  return {
    _type: 'image',
    _sanityAsset: `image@${pathToFileURL(file).href}`,
    ...(alt ? { alt } : {}),
  };
}

/** "/docs/form.pdf" → a file the importer uploads from disk. */
async function file(ref) {
  const f = path.join(DOCS, path.basename(ref));
  if (!(await exists(f))) {
    problems.push(`Missing file ${ref}`);
    return undefined;
  }
  return { _type: 'file', _sanityAsset: `file@${pathToFileURL(f).href}` };
}

async function readMarkdown(file) {
  const src = await readFile(file, 'utf8');
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: src };
  return { data: parseYaml(m[1]) ?? {}, body: m[2] };
}

async function walk(dir, base = dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full, base)));
    else if (entry.name.endsWith('.md')) out.push({ file: full, id: path.relative(base, full).replace(/\.md$/, '') });
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

/** Sanity IDs can't contain "/" (and a "." would make the document private). */
const safeId = (s) => s.replace(/[^a-zA-Z0-9_-]+/g, '--');

const slugify = (s) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// ---------- Markdown → Portable Text ----------

/**
 * Curly quotes and apostrophes, as the old Markdown pipeline added them when it built the site.
 * Sanity stores the text exactly as shown, so we convert once here.
 */
function smartQuotes(spans) {
  let prev = '';
  for (const span of spans) {
    let out = '';
    const t = span.text;
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      const next = t[i + 1] ?? '';
      if (ch === '"') {
        out += !prev || /[\s([{‘“—–-]/.test(prev) ? '“' : '”';
      } else if (ch === "'") {
        const opening = (!prev || /[\s([{“—–-]/.test(prev)) && /[\p{L}\p{N}]/u.test(next) && !/^\d\ds/.test(t.slice(i + 1));
        out += opening ? '‘' : '’';
      } else {
        out += ch;
      }
      prev = ch;
    }
    span.text = out;
  }
}

function inlineToSpans(nodes, marks, markDefs, spans) {
  for (const node of nodes) {
    switch (node.type) {
      case 'text':
        // A single line break inside a paragraph is just a space in Markdown.
        spans.push({ _type: 'span', _key: key(), text: node.value.replace(/\s*\n\s*/g, ' '), marks: [...marks] });
        break;
      case 'strong':
        inlineToSpans(node.children, [...marks, 'strong'], markDefs, spans);
        break;
      case 'emphasis':
        inlineToSpans(node.children, [...marks, 'em'], markDefs, spans);
        break;
      case 'link': {
        const k = key();
        markDefs.push({ _type: 'link', _key: k, href: node.url });
        inlineToSpans(node.children, [...marks, k], markDefs, spans);
        break;
      }
      case 'break':
        spans.push({ _type: 'span', _key: key(), text: '\n', marks: [...marks] });
        break;
      case 'inlineCode':
        spans.push({ _type: 'span', _key: key(), text: node.value, marks: [...marks] });
        break;
      case 'html':
        break; // inline comments
      default:
        problems.push(`Unsupported inline Markdown: ${node.type}`);
    }
  }
}

function makeBlock(children, extra = {}) {
  const markDefs = [];
  const spans = [];
  inlineToSpans(children, [], markDefs, spans);
  smartQuotes(spans);
  // Merge neighbouring spans with the same marks.
  const merged = [];
  for (const s of spans) {
    const last = merged.at(-1);
    if (last && last.marks.join() === s.marks.join()) last.text += s.text;
    else merged.push(s);
  }
  return { _type: 'block', _key: key(), style: 'normal', markDefs, children: merged.length ? merged : [{ _type: 'span', _key: key(), text: '', marks: [] }], ...extra };
}

/** "TODO(school): confirm the date." → "Confirm the date." (with field names in the editor's words) */
function tidyNote(text) {
  const t = text
    .replace(/^TODO\(school\):\s*/, '')
    .replace(/\(heroImage\)/g, '(“Photo at top”)')
    .replace(/\(links\.give\)/g, '(School info & links → Links → Online giving page)');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Returns { blocks, notes } where notes are the TODO(school) comments, moved to "Notes for editors". */
function markdownToBlocks(markdown) {
  const tree = fromMarkdown(markdown);
  const blocks = [];
  const notes = [];

  const visit = (node, ctx = {}) => {
    switch (node.type) {
      case 'paragraph':
        blocks.push(makeBlock(node.children, ctx));
        break;
      case 'heading':
        blocks.push(makeBlock(node.children, { ...ctx, style: node.depth <= 2 ? 'h2' : 'h3' }));
        break;
      case 'blockquote':
        for (const child of node.children) visit(child, { ...ctx, style: 'blockquote' });
        break;
      case 'list':
        for (const item of node.children) {
          for (const child of item.children) {
            if (child.type === 'list') visit(child, { level: (ctx.level ?? 1) + 1 });
            else if (child.type === 'paragraph')
              blocks.push(makeBlock(child.children, { listItem: node.ordered ? 'number' : 'bullet', level: ctx.level ?? 1 }));
            else visit(child, ctx);
          }
        }
        break;
      case 'html': {
        const comment = node.value.match(/^<!--\s*([\s\S]*?)\s*-->$/);
        if (comment) notes.push(tidyNote(comment[1]));
        else problems.push(`Raw HTML in Markdown was dropped: ${node.value.slice(0, 60)}`);
        break;
      }
      case 'thematicBreak':
        break;
      default:
        problems.push(`Unsupported Markdown block: ${node.type}`);
    }
  };
  for (const child of tree.children) visit(child);
  return { blocks, notes: notes.join('\n') };
}

// ---------- Content ----------

// News
for (const { file, id } of await walk(path.join(CONTENT, 'news'))) {
  const { data, body } = await readMarkdown(file);
  const { blocks, notes } = markdownToBlocks(body);
  const date = data.date instanceof Date ? data.date.toISOString().slice(0, 10) : String(data.date);
  docs.push({
    _id: `news-${safeId(id)}`,
    _type: 'news',
    title: data.title,
    date,
    tag: data.tag,
    summary: data.summary,
    slug: { _type: 'slug', current: id },
    image: await image(data.image, data.imageAlt),
    gallery: (await Promise.all((data.gallery ?? []).map((g) => image(g)))).filter(Boolean).map((g) => ({ ...g, _key: key() })),
    body: blocks,
    notes: notes || undefined,
    ...(data.draft ? { _id: `drafts.news-${safeId(id)}` } : {}),
  });
}

// Pages
for (const { file, id } of await walk(path.join(CONTENT, 'pages'))) {
  const { data, body } = await readMarkdown(file);
  const { blocks, notes } = markdownToBlocks(body);
  docs.push({
    _id: `page-${safeId(id)}`,
    _type: 'page',
    title: data.title,
    slug: { _type: 'slug', current: id },
    eyebrow: data.eyebrow,
    summary: data.summary,
    heroImage: await image(data.heroImage, data.heroImageAlt),
    body: blocks,
    order: data.order ?? 100,
    notes: notes || undefined,
  });
}

// Staff
for (const { file, id } of await walk(path.join(CONTENT, 'staff'))) {
  const { data, body } = await readMarkdown(file);
  const { notes } = markdownToBlocks(body);
  docs.push({
    _id: `staff-${safeId(id)}`,
    _type: 'staff',
    name: data.name,
    role: data.role,
    group: data.group ?? 'Teachers',
    photo: await image(data.photo, data.photoAlt),
    email: data.email,
    order: data.order ?? 100,
    notes: notes || undefined,
  });
}

// Calendar
const calendar = JSON.parse(await readFile(path.join(CONTENT, 'calendar.json'), 'utf8'));
const eventIds = new Set();
for (const e of calendar.events) {
  if (!e.title || !e.start) continue;
  let id = `event-${e.start}-${slugify(e.title)}`.slice(0, 120);
  for (let n = 2; eventIds.has(id); n++) id = `${id}-${n}`;
  eventIds.add(id);
  docs.push({ _id: id, _type: 'calendarEvent', title: e.title, start: e.start, end: e.end, note: e.note });
}

// Forms & documents
const documents = JSON.parse(await readFile(path.join(CONTENT, 'documents.json'), 'utf8'));
for (const d of documents.documents) {
  docs.push({
    _id: `file-${slugify(path.basename(d.file).replace(/\.[^.]+$/, ''))}`,
    _type: 'schoolFile',
    title: d.title,
    category: d.category,
    file: await file(d.file),
    updated: d.updated,
  });
}

// Home page
const home = JSON.parse(await readFile(path.join(CONTENT, 'home.json'), 'utf8'));
docs.push({
  _id: 'home',
  _type: 'home',
  hero: { ...home.hero, image: await image(home.hero.image, home.hero.imageAlt), imageAlt: undefined },
  quickLinks: home.quickLinks.map((q) => ({ _type: 'quickLink', _key: key(), ...q })),
  pillars: { ...home.pillars, items: home.pillars.items.map((p) => ({ _type: 'pillar', _key: key(), ...p })) },
  admissions: home.admissions,
  support: home.support,
});

// School info, and the alert banner as its own document
const { alert, ...settings } = JSON.parse(await readFile(path.join(CONTENT, 'settings.json'), 'utf8'));
docs.push({ _id: 'settings', _type: 'settings', ...settings });
docs.push({ _id: 'alertBanner', _type: 'alertBanner', ...alert });

// ---------- Write ----------

/** Drop undefined and empty-string values so Sanity doesn't store blank fields. */
const clean = (v) =>
  JSON.parse(JSON.stringify(v, (k, val) => (val === undefined || (val === '' && k !== 'text') ? undefined : val)));

await writeFile(OUT, docs.map((d) => JSON.stringify(clean(d))).join('\n') + '\n');

const count = (t) => docs.filter((d) => d._type === t).length;
console.log(
  `Wrote ${docs.length} documents to ${path.relative(process.cwd(), OUT)}: ` +
    `${count('news')} news, ${count('page')} pages, ${count('staff')} staff, ${count('calendarEvent')} calendar dates, ` +
    `${count('schoolFile')} files, plus the home page, school info and alert banner.`,
);
if (problems.length) {
  console.warn(`\n${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
  process.exitCode = 1;
}
