import {defineArrayMember, defineField, defineType} from 'sanity'
import {ComposeIcon} from '@sanity/icons/Compose'
import {NEWS_TAGS, formatDate, notesField, photoField, slugify} from './shared'

export const news = defineType({
  name: 'news',
  title: 'News story',
  type: 'document',
  icon: ComposeIcon,
  fields: [
    defineField({
      name: 'title',
      title: 'Headline',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'date',
      title: 'Date',
      type: 'date',
      initialValue: () => new Date().toLocaleDateString('en-CA'),
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'tag',
      title: 'Category',
      type: 'string',
      options: {list: [...NEWS_TAGS], layout: 'radio', direction: 'horizontal'},
      initialValue: 'Announcements',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'summary',
      title: 'Short summary',
      type: 'text',
      rows: 2,
      description: 'One or two sentences (160 characters max). Shown on the home page and the news page.',
      validation: (rule) => rule.required().max(160),
    }),
    photoField({name: 'image', title: 'Photo (optional)'}),
    defineField({
      name: 'body',
      title: 'Story',
      type: 'blockContent',
    }),
    defineField({
      name: 'gallery',
      title: 'More photos (gallery)',
      type: 'array',
      description:
        'Drag several photos here at once. They appear as a gallery under the story. Only use photos of students who have a signed photo release.',
      options: {layout: 'grid'},
      of: [
        defineArrayMember({
          type: 'image',
          options: {hotspot: true},
          fields: [
            defineField({
              name: 'alt',
              title: 'Photo description (optional)',
              type: 'string',
              description: "If you leave this blank, the site says 'Photo 3 of 12 from <headline>'.",
            }),
          ],
        }),
      ],
      validation: (rule) => rule.max(40),
    }),
    defineField({
      name: 'slug',
      title: 'Web address',
      type: 'slug',
      description:
        'Optional. Leave blank and the address is made from the date and headline. Changing it later breaks links people have shared.',
      options: {
        source: (doc) => `${(doc as {date?: string}).date ?? ''}-${(doc as {title?: string}).title ?? ''}`,
        slugify: (input) => slugify(input).replaceAll('/', '-'),
      },
      validation: (rule) =>
        rule.custom((value) =>
          !value?.current || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.current)
            ? true
            : 'Use lowercase letters, numbers and dashes only',
        ),
    }),
    notesField,
  ],
  orderings: [
    {title: 'Newest first', name: 'dateDesc', by: [{field: 'date', direction: 'desc'}]},
    {title: 'Oldest first', name: 'dateAsc', by: [{field: 'date', direction: 'asc'}]},
  ],
  preview: {
    select: {title: 'title', date: 'date', tag: 'tag', media: 'image'},
    prepare: ({title, date, tag, media}) => ({
      title,
      subtitle: [formatDate(date), tag].filter(Boolean).join(' · '),
      media,
    }),
  },
})
