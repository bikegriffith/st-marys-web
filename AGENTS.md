# AGENTS.md

Guidance for AI agents and developers working on this repo. Read [`README.md`](README.md) first for the big picture.

## The one-paragraph version

This is a static [Astro](https://astro.build) site for a K–8 Catholic school, maintained by non-technical office staff through [Pages CMS](https://pagescms.org). All content lives in this repo: Markdown and JSON in `src/content/`, photos in `src/assets/uploads/`, and files in `public/docs/`. Each Pages CMS save is a commit to `main`, and Cloudflare Workers Builds deploys it as static assets (`wrangler.jsonc`). The guiding goal is that **someone at the school can run this after handoff without debugging anything**, so keep the moving parts few.

## Commands

```sh
npm run dev       # local dev server
npm run build     # must pass before you commit
npm run check     # astro check, must report 0 errors
```

## How the pieces connect

- **Content schemas** live in `src/content.config.ts` (news, pages, staff collections).
- **The CMS editing forms** live in `.pages.yml`. **Keep `.pages.yml` and the content files in sync.** If you add or rename a field, update both, or staff will see broken or missing fields.
- **Calendar and documents** are plain JSON (`src/content/calendar.json`, `src/content/documents.json`), read by helpers in `src/lib/site.ts`. Calendar events are all-day (`start`, optional `end` = last day, `title`, optional `note`). `/calendar.ics` is generated from them by `src/pages/calendar.ics.ts`.
- **Images** in content use the `@uploads/` alias (`image: "@uploads/photo.jpg"`) and are resized at build time with `astro:assets`. News posts have an optional `image` + `imageAlt` and an optional `gallery` list.
- **Inner pages** render through `src/pages/[...slug].astro`. Nested pages (e.g. `about/principal.md`) get a "More in this section" list automatically.
- **Navigation** is `mainNav` in `src/lib/site.ts`. Items can have `children`, which show as a dropdown.
- **Design tokens** live in `src/styles/global.css`. The approved mockup is in `design/`.

## Rules

1. **Never invent facts about the school.** The sources of truth are the old Google Site (https://sites.google.com/stmaryakron.com/stmaryakron-school/home) and the parish site (https://www.stmaryakron.com/; it blocks automated fetches, so read it in a browser). Marketing polish is fine where those sites say nothing, but don't make up quotes, names, emails, hours, statistics or event details. Mark anything unconfirmed with a `<!-- TODO(school): ... -->` comment.
2. **Don't add services, schedules or API integrations** (Google APIs, cron jobs, databases, a hosted headless CMS) without a strong reason and the owner's agreement. Pulling the calendar and forms from Google was tried and removed on purpose.
3. **Shrink photos before you commit them** (`node scripts/shrink-photos.mjs`), so full-size originals never enter git history. Only use photos of students who have a photo release.
4. **Don't commit or push without asking.** Every push to `main` deploys to production.
5. **Never create accounts or handle credentials.** Ask the human to do it.
6. **Accessibility is required:** WCAG 2.2 AA, real alt text, one `<h1>` per page, keyboard-usable menus, sufficient contrast.
7. **Keep dependencies minimal.** Prefer platform features and Astro built-ins.

## Writing copy

Use plain, warm language at about an 8th-grade reading level. Always write "St. Mary Catholic School". Use the school's own wording where it exists (the mission statement and parent quotes on the About page are word for word from the old site). Mark dates you've estimated, such as on news stories, as TODO.
