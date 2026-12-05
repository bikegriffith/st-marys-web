#!/usr/bin/env node
/**
 * Pulls the school's documents (Google Drive) and calendar (Google Calendar iCal)
 * into src/data/cache/*.json before each build.
 *
 * Rule: this script must NEVER fail the build. If anything goes wrong, it logs a
 * warning and leaves the last good JSON in place.
 *
 * Environment (Cloudflare build variables / secrets):
 *   GOOGLE_API_KEY             API key restricted to the Google Drive API
 *   DRIVE_POLICIES_FOLDER_ID   "Accreditation & Policies" folder ID
 *   DRIVE_FORMS_FOLDER_ID      "Forms" folder ID
 *   CALENDAR_ICS_URL           The school calendar's public iCal address
 *
 * The Drive folders must be shared "Anyone with the link can view" for an API key to work.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import ical from 'node-ical';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CACHE = path.join(ROOT, 'src/data/cache');
const DOCS_OUT = path.join(ROOT, 'public/docs');
const env = process.env;

const log = (...a) => console.log('[google-data]', ...a);
const warn = (...a) => console.warn('[google-data] WARNING:', ...a);

const GROUPS = [
  {
    folder: 'Accreditation & Policies',
    slug: 'policies',
    envKey: 'DRIVE_POLICIES_FOLDER_ID',
    description: 'Documents Ohio requires us to post, plus school-wide policies.',
  },
  {
    folder: 'Forms',
    slug: 'forms',
    envKey: 'DRIVE_FORMS_FOLDER_ID',
    description: 'Download, print and return to the school office unless the form says otherwise.',
  },
];

const GOOGLE_EXPORTS = {
  'application/vnd.google-apps.document': 'application/pdf',
  'application/vnd.google-apps.spreadsheet': 'application/pdf',
  'application/vnd.google-apps.presentation': 'application/pdf',
};

const TYPE_LABEL = {
  'application/pdf': 'PDF',
  'application/msword': 'Word',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word',
  'application/vnd.ms-excel': 'Excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'Excel',
  'image/jpeg': 'Image',
  'image/png': 'Image',
};

const EXT = { PDF: 'pdf', Word: 'docx', Excel: 'xlsx', Image: 'jpg' };

/** "2026-08-15 Background Check Policy.pdf" -> "Background Check Policy" */
function cleanTitle(name) {
  return name
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/^\d{4}[-_.]\d{2}[-_.]\d{2}[\s_-]*/, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function slugify(s) {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
}

async function fetchJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url.replace(/key=[^&]+/, 'key=REDACTED')}`);
  return res.json();
}

async function download(url, dest) {
  const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`${res.status} downloading ${dest}`);
  await writeFile(dest, Buffer.from(await res.arrayBuffer()));
}

async function fetchDocuments() {
  const key = env.GOOGLE_API_KEY;
  const configured = GROUPS.filter((g) => env[g.envKey]);
  if (!key || configured.length === 0) {
    log('Drive not configured (GOOGLE_API_KEY / DRIVE_*_FOLDER_ID). Keeping cached documents.');
    return;
  }

  const previous = JSON.parse(await readFile(path.join(CACHE, 'documents.json'), 'utf8'));
  await mkdir(DOCS_OUT, { recursive: true });
  const groups = [];

  for (const g of GROUPS) {
    const folderId = env[g.envKey];
    if (!folderId) {
      const old = previous.groups.find((p) => p.slug === g.slug);
      if (old) groups.push(old);
      continue;
    }
    const q = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
    const fields = encodeURIComponent('files(id,name,mimeType,modifiedTime,size)');
    const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=${fields}&orderBy=name&pageSize=200&supportsAllDrives=true&includeItemsFromAllDrives=true&key=${key}`;
    const { files = [] } = await fetchJson(url);

    const items = [];
    for (const f of files) {
      if (f.mimeType === 'application/vnd.google-apps.folder') continue;
      const exportAs = GOOGLE_EXPORTS[f.mimeType];
      const type = exportAs ? 'PDF' : TYPE_LABEL[f.mimeType] ?? 'File';
      const title = cleanTitle(f.name);
      const fileName = `${slugify(title) || f.id}.${EXT[type] ?? 'bin'}`;
      const src = exportAs
        ? `https://www.googleapis.com/drive/v3/files/${f.id}/export?mimeType=${encodeURIComponent(exportAs)}&key=${key}`
        : `https://www.googleapis.com/drive/v3/files/${f.id}?alt=media&supportsAllDrives=true&key=${key}`;
      // Mirror the file onto the website so links keep working even if Drive sharing changes.
      await mkdir(path.join(DOCS_OUT, g.slug), { recursive: true });
      await download(src, path.join(DOCS_OUT, g.slug, fileName));
      items.push({
        title,
        href: `/docs/${g.slug}/${fileName}`,
        driveUrl: `https://drive.google.com/file/d/${f.id}/view`,
        type,
        modified: f.modifiedTime,
        sizeKb: f.size ? Math.round(Number(f.size) / 1024) : undefined,
      });
    }
    items.sort((a, b) => a.title.localeCompare(b.title, 'en', { numeric: true }));
    groups.push({ folder: g.folder, slug: g.slug, description: g.description, items });
    log(`${g.folder}: ${items.length} file(s)`);
  }

  await writeFile(
    path.join(CACHE, 'documents.json'),
    JSON.stringify({ sample: false, fetchedAt: new Date().toISOString(), groups }, null, 2) + '\n',
  );
}

function toYmd(d) {
  // node-ical marks all-day events with dateOnly; format in Eastern time.
  return d.toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
}

async function fetchCalendar() {
  const url = env.CALENDAR_ICS_URL;
  if (!url) {
    log('Calendar not configured (CALENDAR_ICS_URL). Keeping cached calendar.');
    return;
  }
  const data = await ical.async.fromURL(url);
  const now = new Date();
  // Keep from the start of the current school year (Aug 1) through 18 months out.
  const yearStart = new Date(now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1, 7, 1);
  const horizon = new Date(now.getFullYear() + 1, now.getMonth() + 6, 1);
  const events = [];

  for (const ev of Object.values(data)) {
    if (ev.type !== 'VEVENT' || !ev.start) continue;
    const allDay = ev.datetype === 'date' || ev.start.dateOnly === true;
    const push = (start, end) => {
      if (start < yearStart || start > horizon) return;
      events.push({
        title: String(ev.summary ?? 'Event').trim(),
        start: allDay ? toYmd(start) : start.toISOString(),
        end: end ? (allDay ? toYmd(new Date(end.getTime() - 1)) : end.toISOString()) : undefined,
        allDay,
        note: ev.location ? String(ev.location).trim() : undefined,
      });
    };
    if (ev.rrule) {
      const duration = ev.end ? ev.end.getTime() - ev.start.getTime() : 0;
      for (const occ of ev.rrule.between(yearStart, horizon, true)) {
        push(occ, duration ? new Date(occ.getTime() + duration) : undefined);
      }
    } else {
      push(ev.start, ev.end);
    }
  }

  events.sort((a, b) => a.start.localeCompare(b.start));
  await writeFile(
    path.join(CACHE, 'calendar.json'),
    JSON.stringify(
      { source: 'Google Calendar', fetchedAt: new Date().toISOString(), icsUrl: url, events },
      null,
      2,
    ) + '\n',
  );
  log(`Calendar: ${events.length} event(s)`);
}

async function run(name, fn) {
  try {
    await fn();
  } catch (err) {
    warn(`${name} failed, keeping the last good copy. ${err?.message ?? err}`);
  }
}

if (!existsSync(CACHE)) await mkdir(CACHE, { recursive: true });
await run('Documents', fetchDocuments);
await run('Calendar', fetchCalendar);
