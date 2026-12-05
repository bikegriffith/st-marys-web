import settings from '../content/settings.json';
import documentsData from '../data/cache/documents.json';
import calendarData from '../data/cache/calendar.json';
import type { ImageMetadata } from 'astro';
import { existsSync } from 'node:fs';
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
export type CalendarEvent = {
  title: string;
  start: string; // YYYY-MM-DD (all-day) or ISO date-time
  end?: string;
  allDay: boolean;
  note?: string;
};

const TZ = 'America/New_York';

export function eventDate(e: CalendarEvent): Date {
  // All-day events: anchor at noon Eastern so the day never shifts.
  return e.allDay ? new Date(`${e.start}T12:00:00-05:00`) : new Date(e.start);
}

export function allEvents(): CalendarEvent[] {
  return [...(calendarData.events as CalendarEvent[])].sort(
    (a, b) => eventDate(a).getTime() - eventDate(b).getTime(),
  );
}

export function upcomingEvents(limit = 4, from = new Date()): CalendarEvent[] {
  const startOfToday = new Date(from.toLocaleDateString('en-CA', { timeZone: TZ }) + 'T00:00:00-05:00');
  return allEvents()
    .filter((e) => eventDate(e) >= startOfToday)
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
  time: (d: Date) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TZ }),
  /** For dates without a time (news posts): format in UTC so the day never shifts. */
  dateOnly: (d: Date) => d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }),
  shortMonthYear: (d: Date) => d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: TZ }),
};

export const calendarMeta = { source: calendarData.source, fetchedAt: calendarData.fetchedAt, icsUrl: calendarData.icsUrl };

// ---------- Documents (Google Drive) ----------
export type DocItem = { title: string; href: string; driveUrl?: string; type: string; modified: string; sizeKb?: number };
export type DocGroup = { folder: string; slug: string; description?: string; items: DocItem[] };

export const documents = documentsData as { sample: boolean; fetchedAt: string; groups: DocGroup[] };

/**
 * Mirrored files live in public/docs. If a build could not download them (Drive was down),
 * fall back to the Drive link so nothing 404s.
 */
function withWorkingHref(d: DocItem): DocItem {
  if (d.href.startsWith('/docs/') && !existsSync(join(process.cwd(), 'public', d.href)) && d.driveUrl) {
    return { ...d, href: d.driveUrl };
  }
  return d;
}

export function docGroup(slug: string): DocGroup | undefined {
  const g = documents.groups.find((x) => x.slug === slug);
  return g ? { ...g, items: g.items.map(withWorkingHref) } : undefined;
}

export function allDocGroups(): DocGroup[] {
  return documents.groups.map((g) => ({ ...g, items: g.items.map(withWorkingHref) }));
}

export function docMeta(d: DocItem): string {
  const when = d.modified ? fmt.shortMonthYear(new Date(d.modified)) : '';
  return [d.type, when].filter(Boolean).join(' · ');
}
