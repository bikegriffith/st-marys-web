# St. Mary Catholic School website

The website for St. Mary Catholic School (K–8, Akron, Ohio, Diocese of Cleveland). It replaces the school's old Google Site.

**How it works, in one line:** office staff edit everything in [Sanity Studio](https://www.sanity.io/docs/studio), a website editor that runs in the browser → when they click **Publish**, Sanity tells Cloudflare → Cloudflare rebuilds and publishes the site in about 2 minutes.

The published site is plain static files on Cloudflare. It doesn't call Sanity while people browse, so visitors never wait on it. It costs $0/month apart from a domain (see [What Sanity costs](#what-sanity-costs)).

- **Office staff and tech team:** see [`docs/runbook.md`](docs/runbook.md) for everyday tasks.
- **Developers and AI agents:** see [`AGENTS.md`](AGENTS.md) for how the code fits together and the rules for changing it.

## Who does what

| Who | How often | What they do | Tools |
|---|---|---|---|
| Office staff | Weekly | News and photos, calendar dates, forms, the snow-day banner | Sanity Studio (sign in with their school Google account) |
| School tech team | Monthly / yearly | Accounts and access, yearly rollover, rolling back a bad change | sanity.io/manage, Cloudflare dashboard |
| Builder | Rarely | Design and code changes | This repo |

Everything non-builders do works in a Chromebook browser.

## Develop

Node 22.21+.

```sh
npm install
npm run dev      # http://localhost:4321, using the content in Sanity
npm run build    # build into dist/
npm run check    # type-check

cd studio
npm install
npm run dev      # the editor at http://localhost:3333
npm run deploy   # publish the editor at https://stmaryakron.sanity.studio
```

The Sanity project ID and dataset live in [`sanity.project.json`](sanity.project.json). Both the site and the Studio read it. It isn't a secret.

## Where things live

| Path | What |
|---|---|
| `studio/` | Sanity Studio: the editor staff use. Its own `package.json`; Cloudflare doesn't build it |
| `studio/schemaTypes/` | What staff can edit, field by field (news, pages, staff, calendar, forms, home page, school info, alert banner) |
| `studio/structure.ts` | The editor's menu |
| `src/lib/sanity.ts` | The one query that loads all content at build time, plus photo and rich-text helpers |
| `src/lib/site.ts` | Turns that content into what pages use (news list, calendar, forms, settings) |
| `src/pages/docs/[file].ts` | Copies each uploaded form into the site as `/docs/<file name>` |
| `src/pages/calendar.ics.ts` | The calendar feed families subscribe to |
| `src/styles/global.css` | Colors, fonts and spacing |
| `migration/` | The content as it was before Sanity, used once by the import. Delete it after the import |

## Deploys

Cloudflare builds the site from this repo. It isn't GitHub Actions.

- **Publishing in Sanity** → a Sanity webhook calls a Cloudflare deploy hook → live in about 2 minutes.
- **Push to `main`** → live in about 2 minutes.
- **Other branches and pull requests** → a preview link.
- **Build logs and rollback:** Cloudflare → Workers & Pages → **st-marys-web** → Deployments. To undo a bad change, pick the last good deployment and click **Rollback**.
- **If Sanity is down,** the build fails and the last good version stays live. Nothing breaks for visitors.

Photos are downloaded from Sanity and resized when the site is built, so staff can upload phone photos directly. Forms are copied into the site, so their links stay on the school's own address.

**One-time Cloudflare setup:** Workers & Pages → Create → Workers → **Import a repository**. Use build command `npm run build`, deploy command `npx wrangler deploy` and branch deploy command `npx wrangler versions upload`. Optionally set the build variable `SITE_URL` (it defaults to `https://school.stmaryakron.com`).

## Set up Sanity

Do this once, signed in as the shared school account (e.g. `webmaster@stmaryakron.com`). Steps 3–5 run on a computer with Node, not a Chromebook.

1. **Create the project.** Go to [sanity.io/manage](https://www.sanity.io/manage), sign in with Google, and create a project named "St. Mary Catholic School" on the Free plan. Copy its **project ID** into `sanity.project.json`.
2. **Check the dataset.** In the project, open **Datasets**. You need one called `production` with **public** visibility. If it isn't there: `cd studio && npx sanity dataset create production --visibility public`.
3. **Import the current content.** `cd studio && npm install && npx sanity login && npm run import-content`. This uploads every story, page, staff member, calendar date, form and photo. It only creates documents that don't exist yet, so running it twice is safe.
4. **Try the editor locally:** `npm run dev` and open http://localhost:3333. If the browser says the origin isn't allowed, run `npx sanity cors add http://localhost:3333 --credentials`.
5. **Publish the editor:** `npm run deploy`. Staff then use it at `https://stmaryakron.sanity.studio`. (If that name is taken, change `studioHost` in `sanity.project.json` first.)
6. **Rebuild on publish.** In Cloudflare: Workers & Pages → st-marys-web → Settings → Builds → **Deploy Hooks** → create one named "Sanity publish" for branch `main`, and copy its URL. In sanity.io/manage: your project → API → **Webhooks** → Create webhook. Paste the URL, choose dataset `production`, trigger on **Create, Update and Delete**, method **POST**, and leave the filter and projection empty. Drafts don't trigger it; only published changes do.
7. **Invite editors.** sanity.io/manage → Members → Invite, by email. On the Free plan the only roles are Administrator and Viewer, so editors must be Administrators (see below).
8. **Clean up.** Once the site looks right, delete the `migration/` folder.

**Trying Sanity before switching:** do steps 1–5 from the `sanity-cms` branch, and in step 6 create the deploy hook for branch `sanity-cms` instead of `main`. Push the branch, and Cloudflare builds a preview link that updates whenever someone publishes in Sanity. Keep using Pages CMS on `main` meanwhile. If you switch, merge the branch and point the deploy hook at `main`.

## What Sanity costs

The **Free plan** is $0 and covers this site several times over: 20 user seats, 10,000 documents, 100 GB of photos and files, 2 webhooks (we use 1), and free hosting for the editor. Builds use one API request each. Things to know about it:

- **Editors are Administrators.** Free has only the Administrator and Viewer roles, so anyone who edits can also invite people and change project settings. Keep the list short.
- **Content is public.** Free datasets are public. Everything on the site is public anyway, but don't put private information in "Notes for editors". The original photo files (which can include where a phone photo was taken) can be fetched by anyone with the project ID; the website itself only serves resized copies with that information removed.
- **No scheduled publishing or comments** on Free.

Sanity's [non-profit plan](https://www.sanity.io/docs/platform-management/non-profit-plan) gives small schools the Growth plan for free (Editor role, private datasets, scheduled publishing, comments). Apply with the project ID once it exists; they answer within 14 business days. The paid Growth plan is $15 per editor per month.

## Status

| Done | Still to do |
|---|---|
| Every page, the design system and mobile layouts | Set up Sanity (above) and invite office staff |
| Content checked against the old school site and the parish site | Choose the domain and launch (see below) |
| Calendar, forms and photo galleries edited in Sanity | Get answers to the open questions (see below) |
| Staff photos and the old site's news photos | Accessibility and Lighthouse checks before launch |
| Cloudflare deploys from `main` | Hand over to the school |

Open "Needs attention" in the editor to see every fact the school still needs to confirm (these were `TODO(school)` notes in the old Markdown files).

## Launch checklist

1. **Accounts.** Every account should be owned by a shared school account (e.g. `webmaster@stmaryakron.com`) with at least two admins: GitHub (move the repo to a school organization), Cloudflare, and Sanity. Store passwords in the school's password manager and turn on 2-step verification.
2. **Domain.** `stmaryakron.com` belongs to the parish. The recommended option is `school.stmaryakron.com`, which needs one CNAME record from the parish's DNS admin and costs nothing. The alternative is a new domain through Cloudflare Registrar (about $10–15/year).
3. **Search and analytics.** Google Search Console, the Google Business Profile, and Cloudflare Web Analytics (free, no cookies, so no consent banner).
4. **Old site.** Google Sites can't redirect, so replace the old home page with a "We've moved" notice and unpublish it a few months later. Update the parish site's school link and the Facebook and Instagram bio links.

## Requirements the site must keep meeting

- **Ohio law (ORC 3301.164):** the site must post the October enrollment count and the background check policy. Upload both in the editor under Forms & documents → "Accreditation & Policies". They're listed on the home page and the Accreditation page.
- **Accessibility:** WCAG 2.2 AA. Real alt text on photos (the editor won't publish a photo without a description), visible focus, 44px tap targets, good contrast, and a Lighthouse score of 95+ on mobile.
- **Brand:** always "St. Mary Catholic School", with the tagline "A Tradition of Excellence". Use navy, ivory and stone colors, Cormorant Garamond headings and Source Sans 3 body text, fonts hosted with the site. Keep it calm: thin rules, square corners, no gradients, no emoji.
- **Photos of students:** only use photos of students who have a signed photo release.

## Open questions for the school

1. Which domain to use, and who runs the parish's DNS?
2. Should the site keep using the principal's email for contact, or does the office have a general address? Should office hours be published?
3. The adopted nondiscrimination statement (the current text is a placeholder).
4. Current PDFs of the background check policy, the handbook and the October enrollment count.
5. Is "Now enrolling for 2027–28" right? Is the Admissions page's "What to bring" list right?
6. Dates for the news stories brought over from the old site (they're estimates).
7. Six staff email addresses that disagreed on the old site (see "Needs attention" in the editor).
8. A PDF of the supply list (the old site only had a Word file).
9. Original logo files and a photo of the building for the home page.
10. Who on the tech team will be the second admin on GitHub, Cloudflare and Sanity?
