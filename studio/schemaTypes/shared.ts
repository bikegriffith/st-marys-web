import {defineArrayMember, defineField, defineType} from 'sanity'

/**
 * Fields and types shared by several document types.
 */

/** Make a URL-safe slug. Keeps "/" so pages can live under a section (e.g. "families/dress-code"). */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[–—]/g, '-')
    .replace(/[^a-z0-9/]+/g, '-')
    .replace(/-*\/-*/g, '/')
    .replace(/^[-/]+|[-/]+$/g, '')
    .slice(0, 120)
}

type PhotoOptions = {
  name: string
  title: string
  description?: string
  required?: boolean
  group?: string
}

/** A photo with a required description (alt text) for screen readers. */
export function photoField({name, title, description, required, group}: PhotoOptions) {
  return defineField({
    name,
    title,
    type: 'image',
    group,
    description:
      description ?? 'Only use photos of students who have a signed photo release.',
    options: {hotspot: true},
    validation: required ? (rule) => rule.required() : undefined,
    fields: [
      defineField({
        name: 'alt',
        title: 'Photo description',
        type: 'string',
        description:
          "Describe the photo in one sentence for people who use screen readers, e.g. 'Second graders planting tulips in the courtyard'.",
        validation: (rule) =>
          rule.custom((alt, context) => {
            const parent = context.parent as {asset?: unknown} | undefined
            if (parent?.asset && !alt?.trim()) return 'Describe the photo for people using screen readers'
            return true
          }),
      }),
    ],
  })
}

/** Notes for whoever edits next. Never shown on the website. */
export const notesField = defineField({
  name: 'notes',
  title: 'Notes for editors',
  type: 'text',
  rows: 3,
  description:
    "Not shown on the website, but not private either. Use it for reminders like 'confirm the date'. Anything here also appears under “Needs attention”.",
})

/** Rich text for stories and pages: paragraphs, two heading sizes, quotes, lists, bold, italic and links. */
export const blockContent = defineType({
  name: 'blockContent',
  title: 'Text',
  type: 'array',
  of: [
    defineArrayMember({
      type: 'block',
      styles: [
        {title: 'Normal', value: 'normal'},
        {title: 'Heading', value: 'h2'},
        {title: 'Smaller heading', value: 'h3'},
        {title: 'Quote', value: 'blockquote'},
      ],
      lists: [
        {title: 'Bullets', value: 'bullet'},
        {title: 'Numbered', value: 'number'},
      ],
      marks: {
        decorators: [
          {title: 'Bold', value: 'strong'},
          {title: 'Italic', value: 'em'},
        ],
        annotations: [
          defineArrayMember({
            name: 'link',
            title: 'Link',
            type: 'object',
            fields: [
              defineField({
                name: 'href',
                title: 'Link address',
                type: 'url',
                description:
                  'A page on this site like /calendar, a full https:// address, mailto:name@stmaryakron.com or tel:+13302531233.',
                validation: (rule) =>
                  rule.required().uri({allowRelative: true, scheme: ['http', 'https', 'mailto', 'tel']}),
              }),
            ],
          }),
        ],
      },
    }),
  ],
})

/** A link field that accepts a page on the site (/calendar) or a full address. */
export function linkField(name: string, title: string, description?: string) {
  return defineField({
    name,
    title,
    type: 'url',
    description,
    validation: (rule) => rule.uri({allowRelative: true, scheme: ['http', 'https', 'mailto', 'tel']}),
  })
}

export const NEWS_TAGS = ['Faith', 'Academics', 'Community', 'Athletics', 'Announcements'] as const
export const STAFF_GROUPS = ['Administration', 'Teachers', 'Support staff'] as const
export const FILE_CATEGORIES = ['Forms', 'Accreditation & Policies'] as const

/** Format YYYY-MM-DD for previews, e.g. "Fri, Mar 27, 2026". */
export function formatDate(ymd?: string): string {
  if (!ymd) return ''
  const d = new Date(`${ymd}T12:00:00`)
  return d.toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'})
}
