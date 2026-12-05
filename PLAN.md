# St. Mary Catholic School website: build plan

Handoff document for Claude Code (or any developer). Read this whole file before writing code.

## 1. Context

St. Mary Catholic School is a K–8 Catholic school at 750 S. Main Street, Akron, Ohio 44311 (Diocese of Cleveland, founded 1887). Its current site is a Google Site (https://sites.google.com/stmaryakron.com/stmaryakron-school/home). That site is out of date, has no forms library, uses three different school names and is missing documents the school needs for accreditation and Ohio compliance.

The job: replace it with a fast, elegant, accessible site that costs about $0 a month to run and that non-developers can keep current.

**The people who maintain it**

- **Office staff** (weekly): post news, update the calendar, swap PDFs. They are not technical.
- **School tech team** (monthly/yearly): manage accounts and access, do the yearly rollover, trigger a rebuild or roll back. They know Chromebooks and Google Admin. They do not know git, Node or HTML.
- **Builder** (rare): design changes and code.

**Hard constraints**

1. Ongoing cost of about $0/month (a domain at most).
2. Everything a non-builder does must work in a Chromebook browser. No local tools, no terminal.
3. Content the school updates often lives in Google Workspace, which they already use on the stmaryakron.com domain ("Google in, website out").
4. Meet WCAG 2.2 AA. Lighthouse should score at least 95 on every category, on mobile.
5. Everything is owned by school accounts, with at least two admins. No single person holds the only keys.

## 2. Accounts to set up (do this before building)

Create these in order. Store every password in the school's password manager (or a sealed note with the principal), and turn on 2-step verification everywhere.

| # | Account | Who creates it | Purpose | Cost |
|---|---------|----------------|---------|------|
| 1 | **Shared Google account**, e.g. `webmaster@stmaryakron.com`, inside the school's Google Workspace | The school's Google Workspace admin | Owns every other account below, so nothing is tied to one person's email | $0 (Google Workspace for Education) or one license |
| 2 | **Google shared drive "Website"** with folders `Forms`, `Accreditation & Policies`, `Photos` | Workspace admin, from the webmaster account | The office drops PDFs and photos here; the site lists them | $0 |
| 3 | **Public Google Calendar "St. Mary School Calendar"** | Office, from the webmaster account | Source for "Upcoming dates" and the calendar page | $0 |
| 4 | **Google Cloud project** "stmary-website" in the school's Workspace, with the Google Drive API enabled and one API key (restricted to the Drive API) **or** a service account with viewer access to the shared drive | Webmaster account, at console.cloud.google.com | Lets the build read the Drive folders | $0 at this volume |
| 5 | **GitHub organization**, e.g. `stmaryakron` (Free plan) | Webmaster account at github.com | Holds the code. Owners: webmaster account, the builder, one tech-team member | $0 |
| 6 | **Cloudflare account** | Webmaster account at dash.cloudflare.com | Hosting (Workers static assets) and analytics. Add the builder and one tech-team member as members | $0 (free plan) |
| 7 | **Cloudflare Workers Builds** connected to the GitHub repo, plus a deploy hook (see README → Deploys) | Builder, in the Cloudflare dashboard | Cloudflare builds and deploys on every push and nightly; no Cloudflare token lives in GitHub | $0 |
| 8 | **Pages CMS** (pagescms.org): sign in with GitHub, install its GitHub App on the repo, then invite office staff **by email** as collaborators (they do not need GitHub accounts) | Builder | Browser editor for news, pages, staff | $0 hosted version (verify), or self-host |
| 9 | **Domain / DNS**: see decision below | Parish (current owner of stmaryakron.com) or the school | The site's address | $0 for a subdomain, ~$10–15/yr for a new domain |
| 10 | **Google Search Console** (verify the domain) and **Google Business Profile** (claim or update) | Webmaster account | Search listing, map listing, fixing old links | $0 |

**Domain decision (needs an answer before launch):** stmaryakron.com appears to be controlled by the parish and its website vendor.

- **Option A (recommended):** `school.stmaryakron.com`. The parish's DNS admin adds one CNAME record. Free, and keeps the school tied to the parish name.
- **Option B:** a new school domain bought through Cloudflare Registrar (sold at cost), e.g. `stmaryakronschool.org`. Simpler control, but costs ~$10–15/year and is a new name to promote.

## 3. Architecture

```
Office staff ──► Pages CMS (browser) ──► GitHub repo (main) ──┐
Office staff ──► Google Drive folders / Google Calendar ───────┤ read at build time
                                                               ▼
                          Cloudflare Workers Builds: build Astro ─► wrangler deploy ─► Cloudflare Workers (static assets)
                          triggers: push to main · nightly 5:00 a.m. ET (Worker cron → deploy hook) · "Rebuild site now" in Pages CMS
```

- **Framework:** Astro (static output, zero client JS by default). TypeScript. No UI framework unless needed for one island (the mobile menu can be a `<details>`/`<dialog>`, no framework).
- **Hosting:** Cloudflare Workers with static assets (Cloudflare's recommended path for new projects; Pages still works but new features land on Workers). Config is an assets-only `wrangler.jsonc` pointing at `./dist`, with `not_found_handling: "404-page"`.
- **Deploys:** Cloudflare's Git integration (Workers Builds), so builds, logs, secrets and rollbacks all live in the one Cloudflare account and the handover is a single account transfer. GitHub Actions scheduled workflows were rejected because GitHub disables them in a public repo after 60 days without commits, which would silently freeze the calendar and forms over a quiet summer.
  - push to `main` → build + `wrangler deploy`
  - other branches / PRs → build + `wrangler versions upload` (preview URL)
  - nightly at 10:00 UTC (5:00 a.m. ET) → a cron trigger on the site's own Worker (`worker/index.js`) POSTs to a deploy hook, so new Drive files and calendar events appear
  - Pages CMS "Rebuild site now" → `.github/workflows/rebuild.yml` POSTs to the same deploy hook (manual workflows aren't affected by the 60-day rule)
- **Rollback:** Cloudflare dashboard → Workers → st-mary → Deployments → roll back. Document it with screenshots in the runbook.
- **Editor:** Pages CMS, configured with `.pages.yml` in the repo. Collaborators invited by email can edit content and media; config and collaborator management stay with GitHub users.
- **Analytics:** Cloudflare Web Analytics (free, no cookies, so no consent banner).
- **No server, no database, no contact form backend.** Forms that collect data are Google Forms, linked or embedded.

### Build-time data from Google

Write these as Astro content loaders (or a prebuild script that writes JSON into `src/data/`):

1. **Drive documents** (`Forms`, `Accreditation & Policies` folders): list files with the Drive API v3 (`files.list`, `q: '<folderId>' in parents and trashed = false`, fields `id, name, mimeType, modifiedTime, webViewLink, size`). Show each as a row: a clean title (from the filename, with the extension and any leading `YYYY-MM-DD` stripped), file type, and "Updated Mon YYYY". Link to the Drive viewer, or mirror the PDF into `dist/docs/` so links survive Drive permission changes. **Pick mirroring if build time allows; it is more robust.**
2. **Calendar**: fetch the public calendar's iCal feed, parse it with `node-ical` or similar, and expose events for the next 60 days plus the full school year.
3. **Photos** (optional, phase 2): an album from the `Photos` folder, resized at build with `astro:assets`/sharp.

**Failure rule:** if a Google call fails, the build must **not** fail. Use the last good JSON committed in `src/data/cache/` and log a warning. A broken nightly build must never take the site down or empty the forms list.

Secrets: `GOOGLE_API_KEY` (or `GOOGLE_SERVICE_ACCOUNT_JSON`), `DRIVE_FORMS_FOLDER_ID`, `DRIVE_POLICIES_FOLDER_ID`, `CALENDAR_ICS_URL` as Cloudflare build variables/secrets. Never commit them.

## 4. Repo layout

```
/
├─ PLAN.md                 ← this file
├─ README.md               ← how to run, deploy, roll back (for developers)
├─ .pages.yml              ← Pages CMS config
├─ wrangler.jsonc
├─ worker/index.js         ← nightly rebuild (cron → deploy hook); the site itself is static
├─ .github/workflows/rebuild.yml  ← Pages CMS "Rebuild site now" button
├─ design/                 ← mockup screenshots and source (reference only)
├─ public/                 ← favicon, logo SVG, robots.txt
├─ src/
│  ├─ content/
│  │  ├─ news/             ← one .md per story (title, date, tag, image, summary, body)
│  │  ├─ pages/            ← About, Admissions, Tuition, etc. (Markdown + frontmatter)
│  │  ├─ staff/            ← one entry per person (name, role, grade, photo, email)
│  │  └─ settings.json     ← school-wide facts: phone, email, hours, address, enrollment year, alert banner
│  ├─ data/cache/          ← last good Drive/Calendar JSON
│  ├─ loaders/             ← drive.ts, calendar.ts
│  ├─ components/
│  ├─ layouts/
│  └─ pages/
└─ docs/runbook.md         ← source for the tech team's Google Doc runbook
```

Everything a non-developer changes lives in `src/content/` (through Pages CMS) or in Google. They never touch anything else.

## 5. Site map

| Page | Contents | Content source |
|------|----------|----------------|
| **Home** | As in the mockup (section 6) | settings, news, calendar, Drive |
| **About** | History (since 1887), mission, faith life, Diocese of Cleveland, accreditation | pages |
| ↳ Principal's welcome | Letter and photo | pages |
| ↳ Faculty & staff | Grid by grade and role | staff |
| **Admissions** | Why St. Mary, 3 steps, visit request (Google Form), FAQ | pages |
| ↳ Tuition & assistance | EdChoice, diocesan aid, transportation | pages |
| **Families** | Dress code, cellphone policy, supply list, lunch, Google Classroom help, tech help ticket, grades portal, parent resources (current 211/988/Catholic Charities links) | pages |
| **Calendar** | Upcoming list plus full year, with a "Subscribe" link (iCal) | Calendar |
| **Forms & documents** | Searchable list grouped by folder | Drive |
| **Accreditation & policies** | Required Ohio postings (section 7), handbook, nondiscrimination | Drive + pages |
| **News** | Index plus one page per story | news |
| **Support Us** | St. Mary Urban Education Endowment Fund at the Akron Community Foundation, ways to give | pages |
| **Contact** | Address, map link, phone, email, hours | settings |
| **404** | Friendly page with links to the top tasks | — |

Navigation: About · Admissions · Families · Calendar · Forms · Support Us · **Enroll** (button). Utility bar: address, phone, Grades portal, Google Classroom, Tech help, St. Mary Parish.

**Optional alert banner** (snow day, early dismissal): a `settings.alert` field (text + on/off + expiry date) shown at the top of every page. Staff toggle it in Pages CMS; it is live after the ~1-minute deploy.

## 6. Design system (from the approved homepage mockup)

The mockup is in `design/` (desktop and mobile screenshots plus the source `homepage-mockup.dc.html`). Match it closely. The source uses a design-canvas template syntax (`{{ }}`, `<sc-for>`), so read it for structure, copy and styles; don't run it.

**Brand name:** always "St. Mary Catholic School" (matches the logo). Tagline "A Tradition of Excellence".

**Colors**

| Token | Hex | Use |
|-------|-----|-----|
| `navy` | `#16294A` | Primary text, buttons, utility bar, "Why St. Mary" band |
| `navy-deep` | `#101D36` | Footer |
| `ivory` | `#FBF9F4` | Page background |
| `stone` | `#F2EEE3` | Quick-links band, support band |
| `rule` | `#E4DECF` | Hairlines and borders |
| `sky` | `#7FA6CF` | Decorative rules (from the logo) |
| `blue-text` | `#3A6595` | Eyebrows, small labels, date months |
| `slate` | `#3E4859` | Body copy on ivory |
| `muted` | `#56607A` | Secondary text (passes 4.5:1 on ivory) |

**Type:** Cormorant Garamond 500/600 (+ 500 italic) for headings; Source Sans 3 400/500/600 for body. Self-host both with `@fontsource` (no Google Fonts request). Use `font-variant-numeric: lining-nums` on any numbers set in Cormorant. Body is 17px; h1 `clamp(44px, 5.4vw, 70px)`.

**Style rules:** square-ish corners (2px), thin hairlines, generous whitespace, no gradients, no drop shadows except the small hero badge, no emoji. Eyebrow labels in uppercase with 0.2em letter-spacing.

**Mobile rules (already solved in the mockup; keep them):**

- Under 900px: hide the nav and utility links and show a Menu button (icon-only under 640px) that opens a full-screen menu.
- Under 640px: hide the tagline, logo at 48px, buttons full width, quick links in 2 columns, footer brand and contact blocks full width with Families/Connect side by side.

**Logo:** the bell-tower emblem. The mockup uses a low-res screen capture; **get the original vector file from the school** and export an SVG plus a favicon set.

**Photos:** the mockup photos are low-res captures from the old Google Site. Replace them with the school's originals, using only students with signed photo releases. Ask for a photo of the building and its bell tower for the hero.

## 7. Compliance and accreditation requirements

- **Ohio Revised Code 3301.164** requires a chartered nonpublic school to post on its website (1) its enrollment count as of late October of the current school year and (2) its criminal background check policy for staff and volunteers with direct contact with students. Both must be linked from the homepage's "Accreditation & policies" block and from the Accreditation page, and come from the `Accreditation & Policies` Drive folder.
- Accreditation is through the Ohio Catholic School Accrediting Association (OCSAA). Its reporting happens on OCSAA's own portal, not on the website, but keep the Accreditation page's wording current.
- A nondiscrimination statement goes in the footer of every page. **Use the school's adopted wording; the mockup's text is a placeholder.**
- Accessibility: WCAG 2.2 AA. Real alt text on every content image (make the alt field required in Pages CMS), visible focus states, 44px touch targets, a skip link, landmarks, one `<h1>` per page, sufficient contrast. Run axe in CI.

## 8. Pages CMS configuration (`.pages.yml`)

- **News** collection: title, date, tag (Faith / Academics / Community / Athletics / Announcements), image (required), image alt (required), summary (max 160 characters), body. Filename `{year}-{month}-{day}-{primary}`.
- **Pages** collection: title, summary, hero image + alt (optional), body.
- **Staff** collection: name, role, grade/department, photo + alt, email (optional), sort order.
- **Settings** single file: phone, email, office hours, school-day start, enrollment year label (e.g. "2027–28"), alert banner (enabled, message, link, expires).
- Media folder `src/assets/uploads`. Large images are resized at build, so staff can upload phone photos directly.

## 9. Old site

Google Sites cannot set redirects. At launch, replace the old Google Site's home page with a single notice ("Our website has moved to …") linking to the new address, then unpublish it after a few months. Update the parish site's link to the school, the Instagram and Facebook bio links, and the Google Business Profile.

## 10. Milestones

Each milestone ends with a PR, a preview URL, and these checks passing.

1. **Scaffold.** Astro project, design tokens, fonts, layout, header/footer with mobile menu, `wrangler.jsonc`, Cloudflare Workers Builds (push, PR preview, nightly, manual). *Done when* a placeholder home page deploys to a `*.workers.dev` URL from a push to `main`.
2. **Homepage.** Build every section from the mockup with static sample content. *Done when* it matches the mockup at 1440px and 390px and Lighthouse mobile scores at least 95 everywhere.
3. **Content model + editor.** Content collections, `.pages.yml`, migrate all current Google Site text (pages, dress code, cellphone policy, supply list, parent resources, support page, staff). *Done when* a test collaborator invited by email can edit a news post in Pages CMS and see it live after the deploy.
4. **Google data.** Drive and Calendar loaders with caching and the failure rule; Forms page; Calendar page; Accreditation page. *Done when* adding a PDF to the Drive folder and clicking "Rebuild site now" makes it appear, and a broken API key still produces a working site from cache.
5. **Inner pages.** All pages in the site map, the 404 page and the news index/detail pages.
6. **Polish and QA.** axe in CI, Lighthouse CI budgets, meta/OG tags and a share image, `sitemap.xml`, `robots.txt`, structured data (`School`/`EducationalOrganization` with address and phone), favicon set. Test in Chrome on a Chromebook and Safari on an iPhone.
7. **Launch.** Custom domain, Search Console, Cloudflare Web Analytics, old site notice, parish and social links updated.
8. **Handover.** Runbook (as a Google Doc in the Website shared drive), a 90-minute training for the tech team, office-staff quick guide (one page: "How to post news", "How to add a form", "How to turn on the snow-day banner"), and a month of the tech team making changes while the builder watches.

## 11. Runbook topics (for `docs/runbook.md` → Google Doc)

- Where each kind of content lives (table: Pages CMS / Drive folder / Calendar)
- Posting news; adding or replacing a PDF; naming files
- **Yearly rollover checklist (each August):** settings enrollment year, supply list, calendar for the new year, handbook PDF, staff changes, archive last year's news
- **Each November:** upload the new October enrollment count PDF (ORC 3301.164)
- Rebuild now (Pages CMS → Rebuild site now)
- Roll back a bad deploy (Cloudflare → Workers → Deployments)
- Adding or removing an editor (Pages CMS collaborators); removing someone's access to Drive, GitHub and Cloudflare when they leave
- Who to call: domain/DNS (parish vendor), code (builder)

## 12. Open questions for the school

1. Domain: Option A (`school.stmaryakron.com`) or Option B (new domain)? Who runs the parish site's DNS?
2. Original logo files (vector) and 15–25 original photos with releases, including the building.
3. Office email address and hours to publish (the mockup uses `office@stmaryakron.com` and 7:30 a.m.–3:30 p.m. as placeholders).
4. Adopted nondiscrimination statement wording.
5. Background check policy and handbook as current PDFs.
6. Which grades portal "Grade Lock" refers to, and its login URL.
7. Which forms parents ask for most (these go at the top of the Forms page).
8. Who on the tech team will be the second admin on GitHub and Cloudflare.

## 13. Instructions for Claude Code

- Work milestone by milestone. Open one PR per milestone and include the preview URL and Lighthouse/axe results in the PR description.
- Do not create accounts, enter credentials or add secrets. Ask the human to do that (section 2) and to tell you the IDs you need.
- Keep dependencies minimal; prefer platform features over libraries. Pin versions.
- Never let a Google API failure fail the build (section 3).
- Write copy in plain, warm language at about an 8th-grade reading level. Do not invent facts about the school; use `TODO(school):` comments and list them in the PR.
