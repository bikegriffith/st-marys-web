# St. Mary Catholic School website

The website for St. Mary Catholic School, Akron, Ohio. It's a static [Astro](https://astro.build) site hosted free on Cloudflare Workers. Office staff edit it in the browser with [Pages CMS](https://pagescms.org), and documents and calendar dates come from the school's Google Drive and Google Calendar.

See [`PLAN.md`](PLAN.md) for the full plan, the design system and the account setup checklist. See [`docs/runbook.md`](docs/runbook.md) for how the school keeps the site up to date.

## Status

| Milestone (PLAN.md §10) | Status |
|---|---|
| 1. Scaffold, design system, deploy workflow | Done. Needs Cloudflare secrets to deploy |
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

`.github/workflows/deploy.yml` builds and deploys:

- on every push to `main` → production
- on pull requests → a preview version, with the link posted as a PR comment
- nightly at 5:00 a.m. Eastern → picks up new Drive files and calendar events
- on demand → GitHub → Actions → Deploy → **Run workflow**, or **Rebuild site now** in Pages CMS (`rebuild.yml`)

### Secrets and variables (GitHub → Settings → Secrets and variables → Actions)

| Name | Kind | Value |
|---|---|---|
| `CLOUDFLARE_API_TOKEN` | secret | Cloudflare API token with "Edit Cloudflare Workers" |
| `CLOUDFLARE_ACCOUNT_ID` | secret | Cloudflare account ID |
| `GOOGLE_API_KEY` | secret | Google Cloud API key, restricted to the Drive API |
| `DRIVE_POLICIES_FOLDER_ID` | variable | ID of the Drive folder "Accreditation & Policies" |
| `DRIVE_FORMS_FOLDER_ID` | variable | ID of the Drive folder "Forms" |
| `CALENDAR_ICS_URL` | variable | The school calendar's public iCal address |
| `SITE_URL` | variable | e.g. `https://school.stmaryakron.com` |

The Drive folders must be shared "Anyone with the link can view" for the API key to read them. The build mirrors each file into `/docs/…` on the site so links keep working.

### Rolling back

Cloudflare dashboard → Workers & Pages → **st-marys-web** → Deployments → pick the last good one → **Rollback**.
