# Content from before Sanity (delete after the import)

This folder holds the site's content as it was when it was edited in Pages CMS: Markdown and JSON in `content/`, photos in `uploads/`, and forms in `docs/`.

It exists for one reason: `cd studio && npm run import-content` reads it, writes `sanity-import.ndjson` here, and uploads everything to Sanity. Nothing on the website reads this folder.

Once the import is done and the site looks right, delete the whole folder.

What the import does with each part:

| Before | In Sanity |
|---|---|
| `content/news/*.md` | News stories (same web addresses) |
| `content/pages/**/*.md` | Pages (same web addresses) |
| `content/staff/*.md` | Faculty & staff |
| `content/calendar.json` | One Calendar date per event |
| `content/documents.json` + `docs/` | Forms & documents (same `/docs/…` file names) |
| `content/home.json` | Home page |
| `content/settings.json` | School info & links, plus the Alert banner |
| `<!-- TODO(school): … -->` comments | "Notes for editors", listed under "Needs attention" |
