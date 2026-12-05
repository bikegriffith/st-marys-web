# St. Mary Catholic School website

The website for St. Mary Catholic School (K–8, Akron, Ohio, Diocese of Cleveland). It replaces the school's old Google Site.

**How it works, in one line:** office staff edit everything in [Pages CMS](https://pagescms.org) → each save is a commit to this repo → Cloudflare rebuilds and publishes the site in about 2 minutes.

There's no database, no server code, no API keys and nothing on a schedule. It costs $0/month apart from a domain.

- **Office staff and tech team:** see [`docs/runbook.md`](docs/runbook.md) for everyday tasks.
- **Developers and AI agents:** see [`AGENTS.md`](AGENTS.md) for how the code fits together and the rules for changing it.

## Who does what

| Who | How often | What they do | Tools |
|---|---|---|---|
| Office staff | Weekly | News and photos, calendar dates, forms, the snow-day banner | Pages CMS (no GitHub account needed) |
| School tech team | Monthly / yearly | Accounts and access, yearly rollover, rolling back a bad change | Pages CMS, Cloudflare dashboard |
| Builder | Rarely | Design and code changes | This repo |

Everything non-builders do works in a Chromebook browser.

## Develop

Node 22+.

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # build into dist/
npm run check    # type-check
```

## Where things live

| Path | What | Edited in Pages CMS as |
|---|---|---|
| `src/content/news/` | News stories, with optional photo galleries | News |
| `src/content/pages/` | About, Admissions, Families and other pages | Pages |
| `src/content/staff/` | Faculty & staff directory | Staff |
| `src/content/calendar.json` | School calendar (also published as `/calendar.ics`) | Calendar |
| `src/content/documents.json` + `public/docs/` | Forms and policies | Forms & documents |
| `src/content/home.json` | Home page text | Home page |
| `src/content/settings.json` | Phone, links, enrollment year, alert banner | School info & alert banner |
| `src/assets/uploads/` | Photos (resized automatically when the site is built) | (uploads) |
| `.pages.yml` | What Pages CMS lets staff edit | — |
| `src/styles/global.css` | Colors, fonts and spacing | — |
| `design/` | The approved homepage mockup (reference only) | — |

## Deploys

Cloudflare builds the site from this repo. It isn't GitHub Actions.

- **Push to `main`** (including every Pages CMS save) → live in about 2 minutes.
- **Other branches and pull requests** → a preview link.
- **Build logs and rollback:** Cloudflare → Workers & Pages → **st-marys-web** → Deployments. To undo a bad change, pick the last good deployment and click **Rollback**.

The one GitHub Action, `.github/workflows/shrink-photos.yml`, runs only when photos are uploaded. It shrinks them (longest side 2400px, location data removed) and commits the smaller copies.

**One-time Cloudflare setup:** Workers & Pages → Create → Workers → **Import a repository**. Use build command `npm run build`, deploy command `npx wrangler deploy` and branch deploy command `npx wrangler versions upload`. Optionally set the build variable `SITE_URL` (it defaults to `https://school.stmaryakron.com`).

## Status

| Done | Still to do |
|---|---|
| Every page, the design system and mobile layouts | Connect Pages CMS and invite office staff |
| Content checked against the old school site and the parish site | Choose the domain and launch (see below) |
| Calendar, forms and photo galleries edited in Pages CMS | Get answers to the open questions (see below) |
| Staff photos and the old site's news photos | Accessibility and Lighthouse checks before launch |
| Cloudflare deploys from `main` | Hand over to the school |

Search the code for `TODO(school)` to find every fact the school still needs to confirm.

## Launch checklist

1. **Accounts.** Every account should be owned by a shared school account (e.g. `webmaster@stmaryakron.com`) with at least two admins: GitHub (move the repo to a school organization), Cloudflare, and Pages CMS. Store passwords in the school's password manager and turn on 2-step verification.
2. **Domain.** `stmaryakron.com` belongs to the parish. The recommended option is `school.stmaryakron.com`, which needs one CNAME record from the parish's DNS admin and costs nothing. The alternative is a new domain through Cloudflare Registrar (about $10–15/year).
3. **Search and analytics.** Google Search Console, the Google Business Profile, and Cloudflare Web Analytics (free, no cookies, so no consent banner).
4. **Old site.** Google Sites can't redirect, so replace the old home page with a "We've moved" notice and unpublish it a few months later. Update the parish site's school link and the Facebook and Instagram bio links.

## Requirements the site must keep meeting

- **Ohio law (ORC 3301.164):** the site must post the October enrollment count and the background check policy. Upload both under Forms & documents → "Accreditation & Policies". They're listed on the home page and the Accreditation page.
- **Accessibility:** WCAG 2.2 AA. Real alt text on photos, visible focus, 44px tap targets, good contrast, and a Lighthouse score of 95+ on mobile.
- **Brand:** always "St. Mary Catholic School", with the tagline "A Tradition of Excellence". Use navy, ivory and stone colors, Cormorant Garamond headings and Source Sans 3 body text, fonts hosted with the site. Keep it calm: thin rules, square corners, no gradients, no emoji.
- **Photos of students:** only use photos of students who have a signed photo release.

## Open questions for the school

1. Which domain to use, and who runs the parish's DNS?
2. Should the site keep using the principal's email for contact, or does the office have a general address? Should office hours be published?
3. The adopted nondiscrimination statement (the current text is a placeholder).
4. Current PDFs of the background check policy, the handbook and the October enrollment count.
5. Is "Now enrolling for 2027–28" right? Is the Admissions page's "What to bring" list right?
6. Dates for the news stories brought over from the old site (they're estimates).
7. Six staff email addresses that disagreed on the old site (marked `TODO(school)` in `src/content/staff/`).
8. A PDF of the supply list (the old site only had a Word file).
9. Original logo files and a photo of the building for the home page.
10. Who on the tech team will be the second admin on GitHub and Cloudflare?
