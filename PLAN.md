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
3. One place to edit everything. Office staff change news, photos, pages, staff, the calendar and forms in Pages CMS; nothing else has to be kept in sync. (An earlier plan pulled the calendar and forms from Google Drive and Google Calendar. It was dropped because it needed an API key, publicly shared folders and a nightly rebuild that could fail silently.)
4. Meet WCAG 2.2 AA. Lighthouse should score at least 95 on every category, on mobile.
5. Everything is owned by school accounts, with at least two admins. No single person holds the only keys.

## 2. Accounts to set up (do this before building)

Create these in order. Store every password in the school's password manager (or a sealed note with the principal), and turn on 2-step verification everywhere.

| # | Account | Who creates it | Purpose | Cost |
|---|---------|----------------|---------|------|
| 1 | **Shared Google account**, e.g. `webmaster@stmaryakron.com`, inside the school's Google Workspace | The school's Google Workspace admin | Owns every other account below, so nothing is tied to one person's email | $0 (Google Workspace for Education) or one license |
| 2 | **GitHub organization**, e.g. `stmaryakron` (Free plan) | Webmaster account at github.com | Holds the code. Owners: webmaster account, the builder, one tech-team member | $0 |
| 3 | **Cloudflare account** | Webmaster account at dash.cloudflare.com | Hosting (Workers static assets) and analytics. Add the builder and one tech-team member as members | $0 (free plan) |
| 4 | **Cloudflare Workers Builds** connected to the GitHub repo (see README → Deploys) | Builder, in the Cloudflare dashboard | Cloudflare builds and deploys on every push; no tokens or secrets live in GitHub | $0 |
| 5 | **Pages CMS** (pagescms.org): sign in with GitHub, install its GitHub App on the repo, then invite office staff **by email** as collaborators (they do not need GitHub accounts) | Builder | Browser editor for news, pages, staff | $0 hosted version (verify), or self-host |
| 6 | **Domain / DNS**: see decision below | Parish (current owner of stmaryakron.com) or the school | The site's address | $0 for a subdomain, ~$10–15/yr for a new domain |
| 7 | **Google Search Console** (verify the domain) and **Google Business Profile** (claim or update) | Webmaster account | Search listing, map listing, fixing old links | $0 |

**Domain decision (needs an answer before launch):** stmaryakron.com appears to be controlled by the parish and its website vendor.

- **Option A (recommended):** `school.stmaryakron.com`. The parish's DNS admin adds one CNAME record. Free, and keeps the school tied to the parish name.
- **Option B:** a new school domain bought through Cloudflare Registrar (sold at cost), e.g. `stmaryakronschool.org`. Simpler control, but costs ~$10–15/year and is a new name to promote.

## 3. Architecture

```
Office staff ──► Pages CMS (browser) ──► GitHub repo (main) ──► Cloudflare Workers Builds ──► Cloudflare Workers (static assets)
                 news, photos, pages,      every save is            build Astro, wrangler deploy
                 staff, calendar, forms    a commit                 (about 2 minutes, nothing scheduled)
```

- **Framework:** Astro (static output, zero client JS by default). TypeScript. No UI framework unless needed for one island (the mobile menu can be a `<details>`/`<dialog>`, no framework).
- **Hosting:** Cloudflare Workers with static assets (Cloudflare's recommended path for new projects; Pages still works but new features land on Workers). Config is an assets-only `wrangler.jsonc` pointing at `./dist`, with `not_found_handling: "404-page"`.
- **Deploys:** Cloudflare's Git integration (Workers Builds), so builds, logs and rollbacks all live in the one Cloudflare account and the handover is a single account transfer. Because all content is in the repo, every change is a push; there is no scheduled rebuild to fail or be disabled.
  - push to `main` → build + `wrangler deploy`
  - other branches / PRs → build + `wrangler versions upload` (preview URL)
- **Photos:** uploaded through Pages CMS into `src/assets/uploads`. `.github/workflows/shrink-photos.yml` runs only when photos change: it caps them at 2400px, strips location data and commits the smaller files, so the repo grows slowly. Pages are served resized copies made at build time.
- **Rollback:** Cloudflare dashboard → Workers → st-mary → Deployments → roll back. Document it with screenshots in the runbook.
- **Editor:** Pages CMS, configured with `.pages.yml` in the repo. Collaborators invited by email can edit content and media; config and collaborator management stay with GitHub users.
- **Analytics:** Cloudflare Web Analytics (free, no cookies, so no consent banner).
- **No server, no database, no contact form backend.** Forms that collect data are Google Forms, linked or embedded.

### Calendar and documents

- **Calendar** (`src/content/calendar.json`): a list of all-day dates (date, optional last day, title, optional note) edited in Pages CMS. The build also publishes `/calendar.ics`, which families can subscribe to on their phones.
- **Documents** (`src/content/documents.json`): title, category (Forms or Accreditation & Policies), uploaded file (stored in `public/docs`) and an optional "last updated" date. The Forms and Accreditation pages list them.

## 4. Repo layout

```
/
├─ PLAN.md                 ← this file
├─ README.md               ← how to run, deploy, roll back (for developers)
├─ .pages.yml              ← Pages CMS config
├─ wrangler.jsonc
├─ .github/workflows/shrink-photos.yml  ← shrinks uploaded photos (runs only on photo uploads)
├─ design/                 ← mockup screenshots and source (reference only)
├─ public/                 ← favicon, logo SVG, robots.txt
├─ src/
│  ├─ content/
│  │  ├─ news/             ← one .md per story (title, date, tag, image, summary, body)
│  │  ├─ pages/            ← About, Admissions, Tuition, etc. (Markdown + frontmatter)
│  │  ├─ staff/            ← one entry per person (name, role, grade, photo, email)
│  │  ├─ calendar.json     ← school calendar
│  │  ├─ documents.json    ← forms and policies (files in public/docs)
│  │  └─ settings.json     ← school-wide facts: phone, email, hours, address, enrollment year, alert banner
│  ├─ components/
│  ├─ layouts/
│  └─ pages/
└─ docs/runbook.md         ← source for the tech team's Google Doc runbook
```

Everything a non-developer changes lives in `src/content/`, `src/assets/uploads/` and `public/docs/`, all through Pages CMS. They never touch anything else.

## 5. Site map

| Page | Contents | Content source |
|------|----------|----------------|
| **Home** | As in the mockup (section 6) | settings, news, calendar, documents |
| **About** | History (since 1887), mission, faith life, Diocese of Cleveland, accreditation | pages |
| ↳ Principal's welcome | Letter and photo | pages |
| ↳ Faculty & staff | Grid by grade and role | staff |
| **Admissions** | Why St. Mary, 3 steps, visit request (Google Form), FAQ | pages |
| ↳ Tuition & assistance | EdChoice, diocesan aid, transportation | pages |
| **Families** | Dress code, cellphone policy, supply list, lunch, Google Classroom help, parent resources (current 211/988/Catholic Charities links) | pages |
| **Calendar** | Upcoming list plus full year, with a "Subscribe" link (iCal) | Calendar |
| **Forms & documents** | List grouped by category | documents |
| **Accreditation & policies** | Required Ohio postings (section 7), handbook, nondiscrimination | documents + pages |
| **News** | Index plus one page per story | news |
| **Support Us** | St. Mary Urban Education Endowment Fund at the Akron Community Foundation, ways to give | pages |
| **Contact** | Address, map link, phone, email, hours | settings |
| **404** | Friendly page with links to the top tasks | — |

Navigation: About · Admissions · Families · Calendar · Forms · Support Us · **Enroll** (button). Utility bar: address, phone, Google Classroom, St. Mary Parish.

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

- **Ohio Revised Code 3301.164** requires a chartered nonpublic school to post on its website (1) its enrollment count as of late October of the current school year and (2) its criminal background check policy for staff and volunteers with direct contact with students. Both must be linked from the homepage's "Accreditation & policies" block and from the Accreditation page, and are uploaded in Pages CMS under Forms & documents with the category "Accreditation & Policies".
- Accreditation is through the Ohio Catholic School Accrediting Association (OCSAA). Its reporting happens on OCSAA's own portal, not on the website, but keep the Accreditation page's wording current.
- A nondiscrimination statement goes in the footer of every page. **Use the school's adopted wording; the mockup's text is a placeholder.**
- Accessibility: WCAG 2.2 AA. Real alt text on every content image (make the alt field required in Pages CMS), visible focus states, 44px touch targets, a skip link, landmarks, one `<h1>` per page, sufficient contrast. Run axe in CI.

## 8. Pages CMS configuration (`.pages.yml`)

- **News** collection: title, date, tag (Faith / Academics / Community / Athletics / Announcements), image (optional), image alt (required with an image), photo gallery (optional, up to 40 photos), summary (max 160 characters), body. Filename `{year}-{month}-{day}-{primary}`.
- **Pages** collection: title, summary, hero image + alt (optional), body.
- **Staff** collection: name, role, grade/department, photo + alt, email (optional), sort order.
- **Settings** single file: phone, email, office hours, school-day start, enrollment year label (e.g. "2027–28"), alert banner (enabled, message, link, expires).
- Media folder `src/assets/uploads`. Large images are resized at build, so staff can upload phone photos directly.

## 9. Old site

Google Sites cannot set redirects. At launch, replace the old Google Site's home page with a single notice ("Our website has moved to …") linking to the new address, then unpublish it after a few months. Update the parish site's link to the school, the Instagram and Facebook bio links, and the Google Business Profile.

## 10. Milestones

Each milestone ends with a PR, a preview URL, and these checks passing.

1. **Scaffold.** Astro project, design tokens, fonts, layout, header/footer with mobile menu, `wrangler.jsonc`, Cloudflare Workers Builds (push, PR preview). *Done when* a placeholder home page deploys to a `*.workers.dev` URL from a push to `main`.
2. **Homepage.** Build every section from the mockup with static sample content. *Done when* it matches the mockup at 1440px and 390px and Lighthouse mobile scores at least 95 everywhere.
3. **Content model + editor.** Content collections, `.pages.yml`, migrate all current Google Site text (pages, dress code, cellphone policy, supply list, parent resources, support page, staff). *Done when* a test collaborator invited by email can edit a news post in Pages CMS and see it live after the deploy.
4. **Calendar and documents.** Calendar and documents edited in Pages CMS; Forms page; Calendar page with a subscribable feed; Accreditation page. *Done when* uploading a PDF in Pages CMS makes it appear on the Forms page after the deploy.
5. **Inner pages.** All pages in the site map, the 404 page and the news index/detail pages.
6. **Polish and QA.** axe in CI, Lighthouse CI budgets, meta/OG tags and a share image, `sitemap.xml`, `robots.txt`, structured data (`School`/`EducationalOrganization` with address and phone), favicon set. Test in Chrome on a Chromebook and Safari on an iPhone.
7. **Launch.** Custom domain, Search Console, Cloudflare Web Analytics, old site notice, parish and social links updated.
8. **Handover.** Runbook (as a Google Doc in the Website shared drive), a 90-minute training for the tech team, office-staff quick guide (one page: "How to post news", "How to add a form", "How to turn on the snow-day banner"), and a month of the tech team making changes while the builder watches.

## 11. Runbook topics (for `docs/runbook.md` → Google Doc)

- Where each kind of content lives (all in Pages CMS)
- Posting news; adding or replacing a PDF; naming files
- **Yearly rollover checklist (each August):** settings enrollment year, supply list, calendar for the new year, handbook PDF, staff changes, archive last year's news
- **Each November:** upload the new October enrollment count PDF (ORC 3301.164)
- Roll back a bad deploy (Cloudflare → Workers → Deployments)
- Adding or removing an editor (Pages CMS collaborators); removing someone's access to Pages CMS, GitHub and Cloudflare when they leave
- Who to call: domain/DNS (parish vendor), code (builder)

## 12. Open questions for the school

1. Domain: Option A (`school.stmaryakron.com`) or Option B (new domain)? Who runs the parish site's DNS?
2. Original logo files (vector) and 15–25 original photos with releases, including the building.
3. Office email address and hours to publish (the mockup uses `office@stmaryakron.com` and 7:30 a.m.–3:30 p.m. as placeholders).
4. Adopted nondiscrimination statement wording.
5. Background check policy and handbook as current PDFs.
6. Which forms parents ask for most (these go at the top of the Forms page).
7. Who on the tech team will be the second admin on GitHub and Cloudflare.

## 13. Instructions for Claude Code

- Work milestone by milestone. Open one PR per milestone and include the preview URL and Lighthouse/axe results in the PR description.
- Do not create accounts, enter credentials or add secrets. Ask the human to do that (section 2) and to tell you the IDs you need.
- Keep dependencies minimal; prefer platform features over libraries. Pin versions.
- Write copy in plain, warm language at about an 8th-grade reading level. Do not invent facts about the school; use `TODO(school):` comments and list them in the PR.
