# St. Mary Catholic School website

The website for St. Mary Catholic School, Akron, Ohio. It's a static [Astro](https://astro.build) site hosted free on Cloudflare Workers. Office staff edit everything (news, photos, pages, staff, the calendar and forms) in the browser with [Pages CMS](https://pagescms.org), which saves each change as a commit to this repo. There is no database and no other service to keep in sync.

See [`PLAN.md`](PLAN.md) for the full plan, the design system and the account setup checklist. See [`docs/runbook.md`](docs/runbook.md) for how the school keeps the site up to date.

## Status

| Milestone (PLAN.md §10) | Status |
|---|---|
| 1. Scaffold, design system, deploys | Done. Needs the Cloudflare repo connection (see Deploys) |
| 2. Homepage | Done |
| 3. Content model + Pages CMS config | Done. Needs Pages CMS connected |
| 4. Calendar + forms (edited in Pages CMS) | Done. Forms list is empty until the office uploads files |
| 5. Inner pages | Done (about, principal, faculty, admissions, tuition, families, dress code, cellphone policy, supply list, parent resources, support, contact, calendar, forms, accreditation, news, 404) |
| 6. Polish and QA | Partly done |
| 7. Launch | Not started (domain decision pending) |
| 8. Handover | Runbook drafted |

Search the code for `TODO(school)` to find facts the school still needs to confirm.

## Develop

Node 22+.

```sh
npm install
npm run dev            # http://localhost:4321
npm run build          # build the site into dist/
npx wrangler dev       # serve dist/ the way Cloudflare will
```

## Where things live

```
src/content/news/        News stories + photo galleries  ← Pages CMS "News"
src/content/pages/       Inner pages (Markdown)          ← Pages CMS "Pages"
src/content/staff/       Staff directory                 ← Pages CMS "Staff"
src/content/calendar.json  School calendar               ← Pages CMS "Calendar"
src/content/documents.json  Forms and policies list      ← Pages CMS "Forms & documents"
src/content/home.json    Home page text                  ← Pages CMS "Home page"
src/content/settings.json  Phone, links, alert banner    ← Pages CMS "School info & alert banner"
src/assets/uploads/      Photos uploaded in Pages CMS (resized at build)
public/docs/             PDFs and other files uploaded in Pages CMS
src/pages/calendar.ics.ts  Calendar feed families can subscribe to on their phones
scripts/shrink-photos.mjs  Shrinks uploaded photos in the repo (run by GitHub Actions)
src/lib/site.ts          Shared helpers: navigation, dates, documents
src/styles/global.css    Design tokens and base styles
```

Images in content use the `@uploads/` alias (for example `image: "@uploads/spelling-bee.jpg"`), so paths work from any folder.

## Deploys

Cloudflare builds and deploys the site itself (Workers Builds, connected to this repo). Nothing runs on a schedule.

- **Every push to `main`** (including every Pages CMS save) → production, in about 2 minutes
- **Other branches and pull requests** → a preview version, linked from the PR
- **On demand** → Cloudflare → Workers & Pages → st-marys-web → Deployments → Retry build

Build logs: Cloudflare → Workers & Pages → st-marys-web → Deployments → View build.

The only GitHub Action is `.github/workflows/shrink-photos.yml`. When someone uploads photos, it shrinks them (longest side 2400px, location data removed) and commits the smaller copies, which triggers one more build. It only runs when photos change.

### One-time setup (Cloudflare → Workers & Pages → st-marys-web)

1. **Create → Workers → Import a repository**, pick this repo. Production branch `main`.
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
   - Non-production branch deploy command: `npx wrangler versions upload`
2. Optional: **Settings → Builds → Variables and secrets** → `SITE_URL` (e.g. `https://school.stmaryakron.com`, the default if empty). Used for links in the sitemap and social previews.

No API keys or secrets are needed.

### Rolling back

Cloudflare dashboard → Workers & Pages → **st-marys-web** → Deployments → pick the last good one → **Rollback**.
