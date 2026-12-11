import {defineField, defineType} from 'sanity'
import {DocumentTextIcon} from '@sanity/icons/DocumentText'
import {notesField, photoField, slugify} from './shared'

/** Addresses the website already uses for its own pages. A page here can't take them. */
const RESERVED = ['news', 'calendar', 'forms', 'accreditation', 'about/faculty', 'docs', 'calendar.ics', '404']

export const page = defineType({
  name: 'page',
  title: 'Page',
  type: 'document',
  icon: DocumentTextIcon,
  fields: [
    defineField({
      name: 'title',
      title: 'Page title',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Web address',
      type: 'slug',
      description:
        "The part after the site's address, e.g. 'families/dress-code'. Put a page under a section with a slash. The site menu links to these addresses, so don't change them for existing pages.",
      options: {source: 'title', slugify},
      validation: (rule) =>
        rule.required().custom((value) => {
          const s = value?.current ?? ''
          if (!/^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/.test(s))
            return "Use lowercase letters, numbers and dashes, with '/' between sections"
          if (RESERVED.some((r) => s === r || s.startsWith(`${r}/`)))
            return `The website already uses /${s}. Choose a different address.`
          return true
        }),
    }),
    defineField({
      name: 'eyebrow',
      title: 'Small label above the title',
      type: 'string',
    }),
    defineField({
      name: 'summary',
      title: 'Summary',
      type: 'text',
      rows: 2,
      description: 'Shown under the title and in Google results.',
      validation: (rule) => rule.required(),
    }),
    photoField({name: 'heroImage', title: 'Photo at top (optional)'}),
    defineField({
      name: 'body',
      title: 'Page content',
      type: 'blockContent',
    }),
    defineField({
      name: 'order',
      title: 'Sort order',
      type: 'number',
      description: "Order in the 'More in this section' list. Lower numbers come first.",
      initialValue: 100,
    }),
    notesField,
  ],
  orderings: [
    {title: 'Web address', name: 'slugAsc', by: [{field: 'slug.current', direction: 'asc'}]},
    {title: 'Title', name: 'titleAsc', by: [{field: 'title', direction: 'asc'}]},
  ],
  preview: {
    select: {title: 'title', slug: 'slug.current', media: 'heroImage'},
    prepare: ({title, slug, media}) => ({title, subtitle: slug ? `/${slug}` : 'No address yet', media}),
  },
})
