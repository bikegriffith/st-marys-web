# Website runbook (for the school office and tech team)

Copy this into a Google Doc in the **Website** shared drive so everyone can find it.

## Where everything lives

| What | Where you change it | Shows up on the site |
|---|---|---|
| News stories | Pages CMS → **News** | About 2 minutes after saving |
| Page text (About, Admissions, Dress code…) | Pages CMS → **Pages** | About 2 minutes after saving |
| Staff directory | Pages CMS → **Staff** | About 2 minutes after saving |
| Home page text and photo | Pages CMS → **Home page** | About 2 minutes after saving |
| Phone, email, hours, links | Pages CMS → **School info & alert banner** | About 2 minutes after saving |
| Snow day / early dismissal banner | Pages CMS → **School info & alert banner** → Alert banner | About 2 minutes after saving |
| Forms and the supply list | Google Drive → Website → **Forms** | Overnight, or right away with **Rebuild site now** |
| Accreditation documents and policies | Google Drive → Website → **Accreditation & Policies** | Overnight, or right away with **Rebuild site now** |
| Calendar dates | The **St. Mary School Calendar** in Google Calendar | Overnight, or right away with **Rebuild site now** |

Pages CMS: sign in at **app.pagescms.org** with the email address you were invited with.

## Everyday tasks

### Post a news story
1. Pages CMS → News → **Add an entry**.
2. Fill in the headline, date, category, a short summary and the story.
3. Upload a photo and **describe it in one sentence** (for visually impaired visitors). Only use photos of students with a signed photo release.
4. Click **Save**. The story is live in about 2 minutes.

### Add or replace a form
1. Open Google Drive → Website → Forms.
2. Upload the PDF. Name it the way it should appear on the website, e.g. `Field trip permission slip.pdf`. To replace a form, delete the old file first.
3. It appears on the website overnight. Need it sooner? Pages CMS → **Rebuild site now**.

### Turn on the snow-day banner
1. Pages CMS → School info & alert banner.
2. Under **Alert banner**, check **Show the banner**, type the message, and set **Hide automatically after** to tomorrow's date.
3. Save. Turn it off the same way.

## Yearly checklist (each August)

- [ ] School info: update **Enrolling for** and **Current school year**
- [ ] Upload the new **supply list** and **handbook** to Drive; delete last year's
- [ ] Enter the new school year's dates in the Google Calendar
- [ ] Staff: add new staff, remove people who left
- [ ] Home page: refresh the photo and the quick-link descriptions (e.g. "Every 2027–28 date")

## Each November (required by Ohio law)

- [ ] Upload the **October enrollment count** PDF to Drive → Website → Accreditation & Policies, named like `Enrollment count, October 2027.pdf`, and delete last year's
- [ ] Confirm the **background check policy** PDF is current

## If something goes wrong

- **A change didn't show up:** wait 5 minutes and refresh. Still missing? Pages CMS → **Rebuild site now**.
- **The site looks broken after a change:** Cloudflare dashboard → Workers & Pages → st-marys-web → Deployments → choose the last good deployment → **Rollback**. Then tell the builder.
- **A form link doesn't open:** check that the file is still in the Drive folder and that the folder is shared "Anyone with the link can view".

## People and access

- **Adding an editor:** Pages CMS → Collaborators → invite by email (tech team).
- **When someone leaves:** remove them from Pages CMS, the Website shared drive, GitHub and Cloudflare.
- **Domain/DNS:** [who runs the parish website DNS — TODO(school)]
- **Code and design changes:** [builder's name and email — TODO]
- **Every account is owned by** webmaster@stmaryakron.com. Its password is kept [where — TODO(school)].
