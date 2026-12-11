import { loadContent, renderRichText, type SanityImage } from './sanity';

// All content is edited in Sanity and loaded once per build (see ./sanity.ts).
const content = await loadContent();

// ---------- School info ----------
const s = content.settings!;
export const settings = {
  schoolName: s.schoolName,
  tagline: s.tagline ?? '',
  description: s.description ?? '',
  founded: s.founded ?? '',
  address: { street: '', city: '', state: '', stateCode: '', zip: '', ...s.address },
  phone: s.phone ?? '',
  email: s.email ?? '',
  officeHours: s.officeHours ?? '',
  schoolDayStart: s.schoolDayStart ?? '',
  enrollmentYear: s.enrollmentYear ?? '',
  currentSchoolYear: s.currentSchoolYear ?? '',
  nondiscrimination: s.nondiscrimination ?? '',
  links: {
    map: '', googleClassroom: '', parish: '', facebook: '', instagram: '',
    requestInfo: '', scheduleVisit: '', apply: '', give: '',
    ...Object.fromEntries(Object.entries(s.links ?? {}).filter(([, v]) => v)),
  } as Record<'map' | 'googleClassroom' | 'parish' | 'facebook' | 'instagram' | 'requestInfo' | 'scheduleVisit' | 'apply' | 'give', string>,
};

const h = content.home ?? {};
export const home = {
  hero: { eyebrow: '', title: '', intro: '', badgeTitle: '', badgeText: '', ...h.hero } as NonNullable<typeof h.hero> & { title: string },
  quickLinks: h.quickLinks ?? [],
  pillars: { eyebrow: '', title: '', ...h.pillars, items: h.pillars?.items ?? [] },
  admissions: { eyebrow: '', body: '', ...h.admissions, steps: h.admissions?.steps ?? [] },
  support: { title: '', body: '', ...h.support },
};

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

/** Resolve "settings:googleClassroom" style links from content to real URLs. */
export function resolveHref(href: string): string {
  if (href.startsWith('settings:')) {
    const key = href.slice('settings:'.length) as LinkKey;
    return settings.links[key] || '#';
  }
  return href;
}

export function isExternal(href: string): boolean {
  return /^https?:\/\//.test(href);
}

export const fullAddress = `${settings.address.street}, ${settings.address.city}, ${settings.address.state} ${settings.address.zip}`;
export const telHref = `tel:+1${settings.phone.replace(/\D/g, '')}`;

/** Alert banner: on, has a message, and not past its expiry date. */
export function activeAlert() {
  const a = content.alert;
  if (!a?.enabled || !a.message) return null;
  if (a.expires && new Date(`${a.expires}T23:59:59-05:00`) < new Date()) return null;
  return a;
}

// ---------- News, pages and staff ----------

export type NewsPost = {
  id: string; // the URL: /news/<id>
  title: string;
  date: Date;
  tag: string;
  summary: string;
  image?: SanityImage;
  gallery: SanityImage[];
  html: string;
};

/** "2026-03-27" + "Eighth grade leads…" → "2026-03-27-eighth-grade-leads" */
function newsSlug(date: string, title: string) {
  return `${date}-${title}`
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

function uniqueIds<T extends { id: string }>(items: T[]): T[] {
  const seen = new Map<string, number>();
  return items.map((item) => {
    const n = (seen.get(item.id) ?? 0) + 1;
    seen.set(item.id, n);
    return n === 1 ? item : { ...item, id: `${item.id}-${n}` };
  });
}

/** Published stories, newest first. */
export const allNews: NewsPost[] = uniqueIds(
  content.news.map((n) => ({
    id: n.slug || newsSlug(n.date, n.title),
    title: n.title,
    // Dates have no time; midnight UTC, formatted with fmt.dateOnly so the day never shifts.
    date: new Date(n.date),
    tag: n.tag ?? 'Announcements',
    summary: n.summary ?? '',
    image: n.image?.asset ? n.image : undefined,
    gallery: (n.gallery ?? []).filter((g) => g.asset),
    html: renderRichText(n.body),
  })),
);

export type SitePage = {
  id: string; // the URL, e.g. "families/dress-code"
  title: string;
  eyebrow?: string;
  summary: string;
  order: number;
  heroImage?: SanityImage;
  html: string;
};

export const allPages: SitePage[] = content.pages.map((p) => ({
  id: p.slug,
  title: p.title,
  eyebrow: p.eyebrow,
  summary: p.summary ?? '',
  order: p.order ?? 100,
  heroImage: p.heroImage?.asset ? p.heroImage : undefined,
  html: renderRichText(p.body),
}));

export type StaffMember = { name: string; role: string; group: string; email?: string; photo?: SanityImage; order: number };

/** Sorted by sort order, then name. */
export const allStaff: StaffMember[] = content.staff.map((p) => ({
  name: p.name,
  role: p.role ?? '',
  group: p.group ?? 'Teachers',
  email: p.email,
  photo: p.photo?.asset ? p.photo : undefined,
  order: p.order ?? 100,
}));

// ---------- Calendar ----------
// Every event is all-day; times go in the note.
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
  return content.events
    .map((e) => ({ title: e.title, start: e.start, end: e.end ?? undefined, note: e.note ?? undefined }))
    .sort((a, b) => eventDate(a).getTime() - eventDate(b).getTime());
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
// Uploaded in Sanity. Each file is copied into the site at build time as /docs/<file name>
// (see src/pages/docs/[file].ts), so links stay on the school's own address.
export type DocItem = { title: string; href: string; type: string; modified?: string; sizeKb?: number };
export type DocGroup = { folder: string; slug: string; description?: string; items: DocItem[] };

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

/** "Field Trip Form (1).PDF" → "field-trip-form-1.pdf", unique across all documents. */
const docFiles = (() => {
  const used = new Set<string>();
  return content.files.map((f) => {
    const ext = (f.file.extension || f.file.originalFilename?.split('.').pop() || 'pdf').toLowerCase();
    const base =
      (f.file.originalFilename ?? f.title)
        .replace(/\.[^.]+$/, '')
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'document';
    let name = `${base}.${ext}`;
    for (let n = 2; used.has(name); n++) name = `${base}-${n}.${ext}`;
    used.add(name);
    return { ...f, ext, fileName: name };
  });
})();

/** For src/pages/docs/[file].ts: which files to copy into the site. */
export function docDownloads() {
  return docFiles.map((f) => ({ fileName: f.fileName, url: f.file.url }));
}

export function allDocGroups(): DocGroup[] {
  return DOC_CATEGORIES.map((c) => ({
    ...c,
    items: docFiles
      .filter((d) => d.category === c.folder)
      .sort((a, b) => a.title.localeCompare(b.title))
      .map((d) => ({
        title: d.title,
        href: `/docs/${d.fileName}`,
        type: TYPE_LABEL[d.ext] ?? d.ext.toUpperCase(),
        modified: d.updated,
        sizeKb: d.file.size ? Math.round(d.file.size / 1024) : undefined,
      })),
  }));
}

export function docGroup(slug: string): DocGroup | undefined {
  return allDocGroups().find((g) => g.slug === slug);
}

export function docMeta(d: DocItem): string {
  const when = d.modified ? fmt.shortMonthYear(dayDate(d.modified)) : '';
  return [d.type, when].filter(Boolean).join(' · ');
}
