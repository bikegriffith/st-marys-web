import settings from '../content/settings.json';
import documentsData from '../content/documents.json';
import calendarData from '../content/calendar.json';
import type { ImageMetadata } from 'astro';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

export { settings };

export type NavItem = { label: string; href: string; children?: NavItem[] };

export const mainNav: NavItem[] = [
  {
    label: 'About',
    href: '/about',
    children: [
      { label: 'About St. Mary', href: '/about' },
      { label: 'Meet our principal', href: '/about/principal' },
      { label: 'Faculty & staff', href: '/about/faculty' },
      { label: 'Accreditation & policies', href: '/accreditation' },
    ],
  },
  { label: 'Admissions', href: '/admissions' },
  { label: 'Families', href: '/families' },
  { label: 'Calendar', href: '/calendar' },
  { label: 'Forms', href: '/forms' },
  { label: 'Support Us', href: '/support' },
];

type LinkKey = keyof typeof settings.links;

/** Resolve "settings:googleClassroom" style links from content files to real URLs. */
export function resolveHref(href: string): string {
  if (href.startsWith('settings:')) {
    const key = href.slice('settings:'.length) as LinkKey;
    return settings.links[key] ?? '#';
  }
  return href;
}

export function isExternal(href: string): boolean {
  return /^https?:\/\//.test(href);
}

/** Images uploaded through Pages CMS live in src/assets/uploads. Look them up by file name. */
const uploads = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/uploads/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG}',
  { eager: true },
);
export function uploadedImage(path: string | undefined): ImageMetadata | undefined {
  if (!path) return undefined;
  const name = path.split('/').pop();
  const match = Object.entries(uploads).find(([key]) => key.split('/').pop() === name);
  return match?.[1].default;
}

export const fullAddress = `${settings.address.street}, ${settings.address.city}, ${settings.address.state} ${settings.address.zip}`;
export const telHref = `tel:+1${settings.phone.replace(/\D/g, '')}`;

/** Alert banner: on, has a message, and not past its expiry date. */
export function activeAlert() {
  const a = settings.alert;
  if (!a.enabled || !a.message) return null;
  if (a.expires && new Date(`${a.expires}T23:59:59-05:00`) < new Date()) return null;
  return a;
}

// ---------- Calendar ----------
// Edited in Pages CMS (src/content/calendar.json). Every event is all-day; times go in the note.
export type CalendarEvent = {
  title: string;
  start: string; // YYYY-MM-DD
  end?: string; // YYYY-MM-DD, last day (inclusive) of a multi-day event
  note?: string;
};

const TZ = 'America/New_York';

/** Anchor a YYYY-MM-DD date at noon Eastern so the day never shifts. */
export function dayDate(ymd: string): Date {
  return new Date(`${ymd}T12:00:00-05:00`);
}

export function eventDate(e: CalendarEvent): Date {
  return dayDate(e.start);
}

export function allEvents(): CalendarEvent[] {
  return [...(calendarData.events as CalendarEvent[])]
    .filter((e) => e.title && e.start)
    .sort(
    (a, b) => eventDate(a).getTime() - eventDate(b).getTime(),
  );
}

export function upcomingEvents(limit = 4, from = new Date()): CalendarEvent[] {
  const startOfToday = new Date(from.toLocaleDateString('en-CA', { timeZone: TZ }) + 'T00:00:00-05:00');
  return allEvents()
    .filter((e) => dayDate(e.end || e.start) >= startOfToday)
    .slice(0, limit);
}

export const fmt = {
  mon: (d: Date) => d.toLocaleDateString('en-US', { month: 'short', timeZone: TZ }),
  day: (d: Date) => d.toLocaleDateString('en-US', { day: 'numeric', timeZone: TZ }),
  weekday: (d: Date) => d.toLocaleDateString('en-US', { weekday: 'long', timeZone: TZ }),
  monthYear: (d: Date) => d.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: TZ }),
  long: (d: Date) =>
    d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: TZ }),
  medium: (d: Date) => d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: TZ }),
  /** For dates without a time (news posts): format in UTC so the day never shifts. */
  dateOnly: (d: Date) => d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }),
  shortMonthYear: (d: Date) => d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: TZ }),
};



// ---------- Documents ----------
// Edited in Pages CMS (src/content/documents.json); files are uploaded to public/docs.
export type DocItem = { title: string; href: string; type: string; modified?: string; sizeKb?: number };
export type DocGroup = { folder: string; slug: string; description?: string; items: DocItem[] };

type DocEntry = { title: string; file: string; category: string; updated?: string };

export const DOC_CATEGORIES = [
  {
    folder: 'Accreditation & Policies',
    slug: 'policies',
    description: 'Documents Ohio requires us to post, plus school-wide policies.',
  },
  {
    folder: 'Forms',
    slug: 'forms',
    description: 'Download, print and return to the school office unless the form says otherwise.',
  },
] as const;

const TYPE_LABEL: Record<string, string> = {
  pdf: 'PDF', doc: 'Word', docx: 'Word', xls: 'Excel', xlsx: 'Excel', jpg: 'Image', jpeg: 'Image', png: 'Image',
};

function toDocItem(d: DocEntry): DocItem {
  const ext = d.file.split('.').pop()?.toLowerCase() ?? '';
  const local = join(process.cwd(), 'public', d.file);
  const sizeKb = existsSync(local) ? Math.round(statSync(local).size / 1024) : undefined;
  return { title: d.title, href: d.file, type: TYPE_LABEL[ext] ?? ext.toUpperCase(), modified: d.updated, sizeKb };
}

export function allDocGroups(): DocGroup[] {
  const entries = (documentsData.documents as DocEntry[]).filter((d) => d.title && d.file);
  return DOC_CATEGORIES.map((c) => ({
    ...c,
    items: entries
      .filter((d) => d.category === c.folder)
      .sort((a, b) => a.title.localeCompare(b.title))
      .map(toDocItem),
  }));
}

export function docGroup(slug: string): DocGroup | undefined {
  return allDocGroups().find((g) => g.slug === slug);
}

export function docMeta(d: DocItem): string {
  const when = d.modified ? fmt.shortMonthYear(dayDate(d.modified)) : '';
  return [d.type, when].filter(Boolean).join(' · ');
}
