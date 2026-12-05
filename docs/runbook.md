# Website runbook (for the school office and tech team)

Copy this into a Google Doc the office and tech team can find. Everything on the website is edited in one place: **Pages CMS**.

## Where everything lives

| What | Where you change it | Shows up on the site |
|---|---|---|
| News stories | Pages CMS → **News** | About 2 minutes after saving |
| Page text (About, Admissions, Dress code…) | Pages CMS → **Pages** | About 2 minutes after saving |
| Staff directory | Pages CMS → **Staff** | About 2 minutes after saving |
| Home page text and photo | Pages CMS → **Home page** | About 2 minutes after saving |
| Phone, email, hours, links | Pages CMS → **School info & alert banner** | About 2 minutes after saving |
| Snow day / early dismissal banner | Pages CMS → **School info & alert banner** → Alert banner | About 2 minutes after saving |
| Forms and the supply list | Pages CMS → **Forms & documents** | About 2 minutes after saving |
| Accreditation documents and policies | Pages CMS → **Forms & documents** (choose "Accreditation & Policies") | About 2 minutes after saving |
| Calendar dates | Pages CMS → **Calendar** | About 2 minutes after saving |
| Photo galleries | Pages CMS → **News** → a story → **More photos** | About 2 minutes after saving |

Pages CMS: sign in at **app.pagescms.org** with the email address you were invited with.

## Everyday tasks

### Post a news story
1. Pages CMS → News → **Add an entry**.
2. Fill in the headline, date, category, a short summary and the story.
3. Upload a photo and **describe it in one sentence** (for visually impaired visitors). Only use photos of students with a signed photo release.
4. Click **Save**. The story is live in about 2 minutes.

### Add photos to a story
1. Pages CMS → News → open the story (or add a new one).
2. Under **More photos**, click to add photos. You can select or upload several at once (up to 40), and drag them to change the order.
3. Only use photos of students with a signed photo release.
4. Click **Save**. Large phone photos are shrunk automatically, and location data is removed.

### Add or replace a form
1. Pages CMS → **Forms & documents**.
2. To add one: click **Add**, type the title the way it should appear on the website (e.g. "Field trip permission slip"), choose where it appears (Forms or Accreditation & Policies) and upload the file.
3. To replace one: open it and upload the new file. To remove one: delete the entry.
4. Click **Save**. It's live in about 2 minutes.

### Add or change a calendar date
1. Pages CMS → **Calendar** → **Add** (or open an existing date).
2. Fill in the date, what's happening and any details (like a time). For breaks, also fill in the last day.
3. Click **Save**. Families who added the calendar to their phones get the change automatically.

### Turn on the snow-day banner
1. Pages CMS → School info & alert banner.
2. Under **Alert banner**, check **Show the banner**, type the message, and set **Hide automatically after** to tomorrow's date.
3. Save. Turn it off the same way.

## Yearly checklist (each August)

- [ ] School info: update **Enrolling for** and **Current school year**
- [ ] Upload the new **supply list** and **handbook** in Pages CMS → Forms & documents; delete last year's
- [ ] Enter the new school year's dates in Pages CMS → Calendar, and delete last year's
- [ ] Staff: add new staff, remove people who left
- [ ] Home page: refresh the photo and the quick-link descriptions (e.g. "Every 2027–28 date")

## Each November (required by Ohio law)

- [ ] Upload the **October enrollment count** PDF in Pages CMS → Forms & documents (category "Accreditation & Policies"), titled like "Enrollment count, October 2027", and delete last year's
- [ ] Confirm the **background check policy** PDF is current

## If something goes wrong

- **A change didn't show up:** wait 5 minutes and refresh. Still missing? Tell the builder; the build log in Cloudflare will say why.
- **The site looks broken after a change:** Cloudflare dashboard → Workers & Pages → st-marys-web → Deployments → choose the last good deployment → **Rollback**. Then tell the builder.
- **A form link doesn't open:** open it in Pages CMS → Forms & documents and upload the file again.

## People and access

- **Adding an editor:** Pages CMS → Collaborators → invite by email (tech team).
- **When someone leaves:** remove them from Pages CMS, GitHub and Cloudflare.
- **Domain/DNS:** [who runs the parish website DNS — TODO(school)]
- **Code and design changes:** [builder's name and email — TODO]
- **Every account is owned by** webmaster@stmaryakron.com. Its password is kept [where — TODO(school)].
