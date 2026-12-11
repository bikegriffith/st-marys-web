/**
 * Everything the site shows comes from Sanity (the editor office staff use), fetched once per build.
 *
 * - One GROQ query loads all content; pages read it through the helpers in ./site.ts.
 * - The dataset is public (Sanity's free plan), so no token is needed. Drafts are never fetched.
 * - If Sanity can't be reached the build fails, and Cloudflare keeps the last good version live.
 * - Photos are downloaded from Sanity's image CDN at build time and resized by Astro, so the
 *   published site serves its own copies and never depends on Sanity while people browse.
 */
import { toHTML, escapeHTML, uriLooksSafe, type PortableTextComponents } from '@portabletext/to-html';
import GithubSlugger from 'github-slugger';
import project from '../../sanity.project.json';

const API_VERSION = 'v2025-02-19';

export async function sanityQuery<T>(query: string, params: Record<string, unknown> = {}): Promise<T> {
  if (!/^[a-z0-9-]+$/.test(project.projectId)) {
    throw new Error('Set your Sanity project ID in sanity.project.json (see README.md → "Set up Sanity").');
  }
  // The live API rather than the API CDN, so a build started by a publish always sees that publish.
  const url = `https://${project.projectId}.api.sanity.io/${API_VERSION}/data/query/${project.dataset}?perspective=published`;
  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ query, params }),
      });
      if (!res.ok) throw new Error(`Sanity answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
      return ((await res.json()) as { result: T }).result;
    } catch (error) {
      lastError = error;
      await new Promise((r) => setTimeout(r, attempt * 1000));
    }
  }
  throw new Error(`Couldn't load content from Sanity: ${String(lastError)}`);
}

// ---------- Types (the shape the query below returns) ----------

export type SanityImage = {
  alt?: string;
  hotspot?: { x: number; y: number };
  crop?: { top: number; bottom: number; left: number; right: number };
  asset?: { url: string; width: number; height: number };
};

export type PortableText = Array<{ _type: string; _key?: string; [key: string]: unknown }>;

type Raw = {
  settings: RawSettings | null;
  alert: { enabled?: boolean; message?: string; linkLabel?: string; linkHref?: string; expires?: string } | null;
  home: RawHome | null;
  news: Array<{
    _id: string; title: string; date: string; tag: string; summary?: string; slug?: string;
    image?: SanityImage; gallery?: SanityImage[]; body?: PortableText;
  }>;
  pages: Array<{
    _id: string; title: string; slug: string; eyebrow?: string; summary?: string; order?: number;
    heroImage?: SanityImage; body?: PortableText;
  }>;
  staff: Array<{ _id: string; name: string; role?: string; group?: string; email?: string; order?: number; photo?: SanityImage }>;
  events: Array<{ title: string; start: string; end?: string; note?: string }>;
  files: Array<{
    _id: string; title: string; category: string; updated?: string;
    file: { url: string; originalFilename?: string; extension?: string; size?: number };
  }>;
};

export type RawSettings = {
  schoolName: string; tagline?: string; description?: string; founded?: string;
  address?: { street?: string; city?: string; state?: string; stateCode?: string; zip?: string };
  phone?: string; email?: string; officeHours?: string; schoolDayStart?: string;
  enrollmentYear?: string; currentSchoolYear?: string; nondiscrimination?: string;
  links?: Record<string, string | undefined>;
};

export type RawHome = {
  hero?: { eyebrow?: string; title?: string; intro?: string; image?: SanityImage; badgeTitle?: string; badgeText?: string };
  quickLinks?: Array<{ label: string; sub?: string; href: string }>;
  pillars?: { eyebrow?: string; title?: string; items?: Array<{ title: string; body: string }> };
  admissions?: { eyebrow?: string; body?: string; steps?: string[] };
  support?: { title?: string; body?: string };
};

const IMAGE = `{ alt, hotspot, crop, "asset": asset->{ url, "width": metadata.dimensions.width, "height": metadata.dimensions.height } }`;

const CONTENT_QUERY = /* groq */ `{
  "settings": *[_id == "settings"][0],
  "alert": *[_id == "alertBanner"][0]{ enabled, message, linkLabel, linkHref, expires },
  "home": *[_id == "home"][0]{ ..., hero{ ..., image${IMAGE} } },
  "news": *[_type == "news" && defined(title) && defined(date)] | order(date desc, _createdAt desc) {
    _id, title, date, tag, summary, "slug": slug.current, image${IMAGE}, gallery[]${IMAGE}, body
  },
  "pages": *[_type == "page" && defined(title) && defined(slug.current)] | order(slug.current asc) {
    _id, title, "slug": slug.current, eyebrow, summary, order, heroImage${IMAGE}, body
  },
  "staff": *[_type == "staff" && defined(name)] | order(order asc, name asc) {
    _id, name, role, group, email, order, photo${IMAGE}
  },
  "events": *[_type == "calendarEvent" && defined(title) && defined(start)] | order(start asc) { title, start, end, note },
  "files": *[_type == "schoolFile" && defined(title) && defined(file.asset)] | order(title asc) {
    _id, title, category, updated, "file": file.asset->{ url, originalFilename, extension, size }
  }
}`;

let cache: Promise<Raw> | undefined;

/** All site content. Fetched once per build (or once per dev-server start). */
export function loadContent(): Promise<Raw> {
  cache ??= sanityQuery<Raw>(CONTENT_QUERY).then((raw) => {
    if (!raw.settings) {
      throw new Error('Sanity has no "School info & links" document yet. Import the content first (README.md → "Set up Sanity").');
    }
    return raw;
  });
  return cache;
}

// ---------- Images ----------

export type ImageProps = { src: string; width: number; height: number; alt: string };

const MAX_SIZE = 2400; // the site never shows photos larger than this

/**
 * The URL and size to hand to Astro's <Image> for a Sanity photo. Astro downloads it at build
 * time and makes the small copies each page needs.
 *
 * Pass `aspect` (width / height) when the page shows the photo cropped to a fixed shape. If the
 * editor set a crop or focal point (hotspot) in Sanity, the photo is cropped around it.
 */
export function imageProps(img: SanityImage | undefined, opts: { aspect?: number; alt?: string } = {}): ImageProps | undefined {
  const asset = img?.asset;
  if (!img || !asset?.url || !asset.width || !asset.height) return undefined;
  const W = asset.width;
  const H = asset.height;
  const c = img.crop ?? { top: 0, bottom: 0, left: 0, right: 0 };
  let x = c.left * W;
  let y = c.top * H;
  let w = W * (1 - c.left - c.right);
  let h = H * (1 - c.top - c.bottom);
  const edited = Boolean(img.crop || img.hotspot);
  if (opts.aspect && edited) {
    const hx = (img.hotspot?.x ?? 0.5) * W;
    const hy = (img.hotspot?.y ?? 0.5) * H;
    const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
    if (w / h > opts.aspect) {
      const nw = h * opts.aspect;
      x = clamp(hx - nw / 2, x, x + w - nw);
      w = nw;
    } else {
      const nh = w / opts.aspect;
      y = clamp(hy - nh / 2, y, y + h - nh);
      h = nh;
    }
  }
  const rect = [x, y, w, h].map(Math.round);
  const scale = Math.min(1, MAX_SIZE / rect[2], MAX_SIZE / rect[3]);
  const width = Math.round(rect[2] * scale);
  const height = Math.round(rect[3] * scale);
  const params = new URLSearchParams();
  if (rect[0] || rect[1] || rect[2] !== W || rect[3] !== H) params.set('rect', rect.join(','));
  params.set('w', String(width));
  params.set('h', String(height));
  params.set('fit', 'max');
  params.set('q', '90');
  return { src: `${asset.url}?${params.toString().replaceAll('%2C', ',')}`, width, height, alt: opts.alt ?? img.alt ?? '' };
}

// ---------- Rich text ----------

const plainText = (block: { children?: unknown }) =>
  Array.isArray(block.children) ? block.children.map((c: { text?: string }) => c.text ?? '').join('') : '';

/** Turn Sanity rich text into HTML for the `.prose` styles. Headings get the same ids Markdown gave them. */
export function renderRichText(blocks: PortableText | undefined): string {
  if (!blocks?.length) return '';
  const slugger = new GithubSlugger();

  // Consecutive quote paragraphs become one <blockquote>, so a quote and its attribution stay together.
  // A quote paragraph that starts with a dash ("— St. Mary's parent") is the attribution and ends the quote.
  const grouped: PortableText = [];
  for (const block of blocks) {
    const isQuote = block._type === 'block' && block.style === 'blockquote' && !block.listItem;
    const last = grouped.at(-1);
    const quote = { ...block, style: 'normal' };
    if (isQuote && last?._type === 'quoteGroup' && !last.closed) (last.blocks as PortableText).push(quote);
    else if (isQuote) grouped.push({ _type: 'quoteGroup', _key: block._key, blocks: [quote] });
    else grouped.push(block);
    if (isQuote && /^\s*[—–-]\s/.test(plainText(block as never))) grouped.at(-1)!.closed = true;
  }

  const heading = (tag: 'h2' | 'h3') =>
    ({ children, value }: { children?: string; value: { children?: unknown } }) =>
      `<${tag} id="${escapeHTML(slugger.slug(plainText(value)))}">${children ?? ''}</${tag}>`;

  const components: PortableTextComponents = {
    types: {
      quoteGroup: ({ value }) => `<blockquote>${toHTML(value.blocks as never, { components })}</blockquote>`,
    },
    block: { h2: heading('h2'), h3: heading('h3') },
    marks: {
      link: ({ children, value }) => {
        const href = String(value?.href ?? '');
        return href && uriLooksSafe(href) ? `<a href="${escapeHTML(href)}">${children}</a>` : children;
      },
    },
  };
  return toHTML(grouped as never, { components, onMissingComponent: false });
}
