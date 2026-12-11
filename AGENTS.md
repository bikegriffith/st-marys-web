# AGENTS.md

Guidance for AI agents and developers working on this repo. Read [`README.md`](README.md) first for the big picture.

## The one-paragraph version

This is a static [Astro](https://astro.build) site for a K–8 Catholic school, maintained by non-technical office staff through [Sanity Studio](https://www.sanity.io/docs/studio). The code lives in this repo; the content (text, photos, forms, calendar) lives in Sanity. At build time one GROQ query loads everything, photos are downloaded and resized, and forms are copied into the site. Publishing in Sanity fires a webhook at a Cloudflare deploy hook, and Cloudflare Workers Builds deploys the result as static assets (`wrangler.jsonc`). The guiding goal is that **someone at the school can run this after handoff without debugging anything**, so keep the moving parts few.

## Commands

```sh
npm run dev       # local dev server (reads content from Sanity)
npm run build     # must pass before you commit
npm run check     # astro check, must report 0 errors

cd studio
npm run dev       # the editor, at http://localhost:3333
npm run check     # sanity schema validate, must report 0 errors
npm run deploy    # publish the editor (only after schema changes)
```

The dev server loads content once when it starts. Restart it to see changes published in Sanity.

## How the pieces connect

- **What staff can edit** is defined in `studio/schemaTypes/` (one file per document type, shared fields in `shared.ts`). The editor's menu is `studio/structure.ts`.
- **What the site reads** is the one query in `src/lib/sanity.ts`, shaped for pages by `src/lib/site.ts`. **Keep the schema and the query in sync.** If you add or rename a field, update both, then redeploy the Studio (`cd studio && npm run deploy`), or staff will see broken or missing fields.
- **Singletons:** `settings` (school info and links), `home` (home page text) and `alertBanner` each have exactly one document whose `_id` equals the type name. `studio/sanity.config.tsx` stops them being duplicated or deleted.
- **Calendar dates** are `calendarEvent` documents, all-day (`start`, optional `end` = last day, `title`, optional `note`). `/calendar.ics` is generated from them by `src/pages/calendar.ics.ts`.
- **Forms and policies** are `schoolFile` documents. `src/pages/docs/[file].ts` copies each file into the build as `/docs/<slugified original file name>`.
- **Images** come back from the query as `{alt, hotspot, crop, asset: {url, width, height}}`. Pass them through `imageProps()` from `src/lib/sanity.ts` and spread the result into Astro's `<Image>`; Astro downloads and resizes them at build time (`cdn.sanity.io` is allowed in `astro.config.mjs`). Pass `aspect` when the page crops the photo to a fixed shape, so an editor's crop or focal point is respected.
- **Rich text** (news stories and page bodies) is Portable Text, turned into HTML by `renderRichText()` with the same heading ids Markdown used (so links like `/families#google-classroom` keep working).
- **Inner pages** render through `src/pages/[...slug].astro`. A page's address is its `slug`; nested pages (e.g. `about/principal`) get a "More in this section" list automatically.
- **Navigation** is `mainNav` in `src/lib/site.ts`. Items can have `children`, which show as a dropdown.
- **Design tokens** live in `src/styles/global.css`.

## Rules

1. **Never invent facts about the school.** The sources of truth are the old Google Site (https://sites.google.com/stmaryakron.com/stmaryakron-school/home) and the parish site (https://www.stmaryakron.com/; it blocks automated fetches, so read it in a browser). Marketing polish is fine where those sites say nothing, but don't make up quotes, names, emails, hours, statistics or event details. Put anything unconfirmed in the document's "Notes for editors" field, which lists it under "Needs attention" in the editor.
2. **Sanity is the one outside service, chosen on purpose.** Don't add others (Google APIs, cron jobs, databases, server code) without a strong reason and the owner's agreement. Pulling the calendar and forms from Google was tried and removed on purpose. Never let the site call Sanity from the browser; everything is fetched at build time.
3. **Content and photos go in Sanity, not in the repo.** Only use photos of students who have a photo release.
4. **Don't commit or push without asking.** Every push to `main` deploys to production.
5. **Never create accounts or handle credentials.** Ask the human to do it.
6. **Accessibility is required:** WCAG 2.2 AA, real alt text, one `<h1>` per page, keyboard-usable menus, sufficient contrast.
7. **Keep dependencies minimal.** Prefer platform features and Astro built-ins.

## Writing copy

Use plain, warm language at about an 8th-grade reading level. Always write "St. Mary Catholic School". Use the school's own wording where it exists (the mission statement and parent quotes on the About page are word for word from the old site). Note dates you've estimated, such as on news stories, in "Notes for editors".
