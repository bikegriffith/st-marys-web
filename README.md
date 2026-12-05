# St. Mary Catholic School website

The website for St. Mary Catholic School, Akron, Ohio. It's a static [Astro](https://astro.build) site hosted free on Cloudflare Workers. Office staff edit it in the browser with [Pages CMS](https://pagescms.org), and documents and calendar dates come from the school's Google Drive and Google Calendar.

See [`PLAN.md`](PLAN.md) for the full plan, the design system and the account setup checklist. See [`docs/runbook.md`](docs/runbook.md) for how the school keeps the site up to date.

## Status

| Milestone (PLAN.md §10) | Status |
|---|---|
| 1. Scaffold, design system, deploys | Done. Needs the Cloudflare repo connection (see Deploys) |
| 2. Homepage | Done |
| 3. Content model + Pages CMS config | Done. Needs Pages CMS connected |
| 4. Google Drive + Calendar data | Code done. Needs API key and folder IDs |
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
npm run build:offline  # build without contacting Google
npm run build          # fetch Google data, then build
npx wrangler dev       # serve dist/ the way Cloudflare will
```

## Where things live

```
src/content/news/        News stories (Markdown)       ← Pages CMS "News"
src/content/pages/       Inner pages (Markdown)        ← Pages CMS "Pages"
src/content/staff/       Staff directory               ← Pages CMS "Staff"
src/content/home.json    Home page text                ← Pages CMS "Home page"
src/content/settings.json  Phone, links, alert banner  ← Pages CMS "School info & alert banner"
src/assets/uploads/      Photos uploaded in Pages CMS (resized at build)
src/data/cache/          Last good copy of Drive documents and calendar events
scripts/fetch-google-data.mjs  Pulls Drive + Calendar before each build; never fails the build
src/lib/site.ts          Shared helpers: navigation, dates, documents
src/styles/global.css    Design tokens and base styles
```

Images in content use the `@uploads/` alias (for example `image: "@uploads/spelling-bee.jpg"`), so paths work from any folder.

## Deploys

Cloudflare builds and deploys the site itself (Workers Builds, connected to this repo). There are no deploy workflows in GitHub Actions.

- **Every push to `main`** (including Pages CMS saves) → production
- **Other branches and pull requests** → a preview version, linked from the PR
- **Nightly at 5:00 a.m. Eastern** → a cron trigger on the Worker (`wrangler.jsonc`, `worker/index.js`) calls a deploy hook, so new Drive files and calendar events appear
- **On demand** → **Rebuild site now** in Pages CMS (`.github/workflows/rebuild.yml` calls the same deploy hook), or Cloudflare → Workers & Pages → st-marys-web → Deployments → Retry build

Build logs: Cloudflare → Workers & Pages → st-marys-web → Deployments → View build.

### One-time setup (Cloudflare → Workers & Pages → st-marys-web)

1. **Create → Workers → Import a repository**, pick this repo. Production branch `main`.
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
   - Non-production branch deploy command: `npx wrangler versions upload`
2. **Settings → Builds → Variables and secrets** (used by the build, to fetch Google data):

   | Name | Kind | Value |
   |---|---|---|
   | `GOOGLE_API_KEY` | secret | Google Cloud API key, restricted to the Drive API |
   | `DRIVE_POLICIES_FOLDER_ID` | text | ID of the Drive folder "Accreditation & Policies" |
   | `DRIVE_FORMS_FOLDER_ID` | text | ID of the Drive folder "Forms" |
   | `CALENDAR_ICS_URL` | text | The school calendar's public iCal address |
   | `SITE_URL` | text | e.g. `https://school.stmaryakron.com` (defaults to that if empty) |

   All are optional: without the Google values the build uses the last good copy in `src/data/cache/`.
3. **Settings → Builds → Deploy Hooks** → create one for `main`. Copy its URL into:
   - **Settings → Variables and Secrets** (the Worker's runtime secrets, not the build ones) as `DEPLOY_HOOK_URL`, for the nightly rebuild
   - GitHub → Settings → Secrets and variables → Actions as `DEPLOY_HOOK_URL`, for the Pages CMS button

The Drive folders must be shared "Anyone with the link can view" for the API key to read them. The build mirrors each file into `/docs/…` on the site so links keep working.

### Rolling back

Cloudflare dashboard → Workers & Pages → **st-marys-web** → Deployments → pick the last good one → **Rollback**.
