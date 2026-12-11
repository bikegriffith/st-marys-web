# Website runbook (for the school office and tech team)

Copy this into a Google Doc the office and tech team can find. Everything on the website is edited in one place: the **website editor** at **https://stmaryakron.sanity.studio**. Sign in with **Google**, using your school account.

## How editing works

- Changes save by themselves as you type, as a **draft**. Drafts are never on the website.
- Click the green **Publish** button at the bottom right to put your change on the website. It shows up in about 2 minutes.
- Made a mistake? Choose **Discard changes** from the document's ⋯ menu to go back to what's published, or open its **history** to restore an earlier version.
- A red message under a field means something is missing, like a photo description. You can't publish until it's fixed.

## Where everything lives

| What | Where in the editor |
|---|---|
| Snow day / early dismissal banner | **Alert banner (snow days)** |
| News stories and photo galleries | **News** |
| Calendar dates | **Calendar** → Coming up (or All dates) |
| Forms and the supply list | **Forms & documents** → Forms |
| Accreditation documents and policies | **Forms & documents** → Accreditation & Policies |
| Page text (About, Admissions, Dress code…) | **Pages** |
| Staff directory | **Faculty & staff** |
| Home page text and photo | **Home page** |
| Phone, email, hours, links, school year | **School info & links** |
| Things the school still needs to confirm | **Needs attention** |

## Everyday tasks

### Turn on the snow-day banner
1. Open **Alert banner (snow days)**.
2. Turn on **Show the banner**, type the message, and set **Hide automatically after** to today (or tomorrow).
3. Click **Publish**. It's on every page in about 2 minutes. To turn it off, switch it off and publish again.

### Post a news story
1. **News** → the **+** button (Create).
2. Fill in the headline, date, category and a short summary, and write the story.
3. Add a photo and **describe it in one sentence** (for visually impaired visitors). Only use photos of students with a signed photo release.
4. Click **Publish**.

### Add photos to a story
1. Open the story under **News**.
2. Drag several photos at once onto **More photos (gallery)**. Drag them to change the order.
3. Only use photos of students with a signed photo release.
4. Click **Publish**. Large phone photos are fine; the website makes smaller copies.

### Add or replace a form
1. **Forms & documents** → **Forms** (or **Accreditation & Policies**) → **+**.
2. Type the title the way it should appear on the website (e.g. "Field trip permission slip") and upload the file. PDFs are best.
3. To replace a form, open it and upload the new file. To remove one, open its menu (⋯) and choose **Delete**.
4. Click **Publish**.

### Add or change a calendar date
1. **Calendar** → **Coming up** → **+** (or open an existing date).
2. Fill in the date, what's happening and any details (like a time). For breaks, also fill in the last day.
3. Click **Publish**. Families who added the calendar to their phones get the change automatically.

### Crop a staff photo
1. Open the person under **Faculty & staff**, then click the crop icon on their photo.
2. Drag the circle onto their face. The website keeps that part in the frame.
3. Click **Publish**.

## Yearly checklist (each August)

- [ ] School info & links: update **Enrolling for** and **Current school year**
- [ ] Forms & documents: upload the new **supply list** and **handbook**; delete last year's
- [ ] Calendar: enter the new school year's dates, and delete last year's (All dates, sorted by date)
- [ ] Faculty & staff: add new staff, delete people who left
- [ ] Home page: refresh the photo and the quick-link descriptions (e.g. "Every 2027–28 date")

## Each November (required by Ohio law)

- [ ] Forms & documents → Accreditation & Policies: upload the **October enrollment count** PDF, titled like "Enrollment count, October 2027", and delete last year's
- [ ] Confirm the **background check policy** PDF is current

## If something goes wrong

- **A change didn't show up:** open the document and check that the button at the bottom says **Published**, not **Publish**. Wait 5 minutes and refresh. Still missing? Tell the builder; the build log in Cloudflare will say why.
- **The site looks broken after a change:** Cloudflare dashboard → Workers & Pages → st-marys-web → Deployments → choose the last good deployment → **Rollback**. Then undo the change in the editor (the document's history → restore the earlier version) and tell the builder.
- **The editor won't open or sign in:** try another browser, then ask the tech team to check your access at sanity.io/manage → Members.

## People and access

- **Adding an editor:** sanity.io/manage → St. Mary Catholic School → Members → **Invite** by email (tech team). On the free plan, give editors the **Administrator** role; Viewers can only look.
- **When someone leaves:** remove them from Sanity (Members), GitHub and Cloudflare.
- **Domain/DNS:** [who runs the parish website DNS — TODO(school)]
- **Code and design changes:** [builder's name and email — TODO]
- **Every account is owned by** webmaster@stmaryakron.com. Its password is kept [where — TODO(school)].
