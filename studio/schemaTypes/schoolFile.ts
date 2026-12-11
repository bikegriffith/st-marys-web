import {defineField, defineType} from 'sanity'
import {DocumentPdfIcon} from '@sanity/icons/DocumentPdf'
import {FILE_CATEGORIES, formatDate} from './shared'

export const schoolFile = defineType({
  name: 'schoolFile',
  title: 'Form or document',
  type: 'document',
  icon: DocumentPdfIcon,
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      description: "As it should appear on the website, e.g. 'Field trip permission slip'",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'category',
      title: 'Where it appears',
      type: 'string',
      description:
        "“Accreditation & Policies” documents also show on the home page and the Accreditation page. Ohio requires the October enrollment count and the background check policy there.",
      options: {list: [...FILE_CATEGORIES], layout: 'radio'},
      initialValue: 'Forms',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'file',
      title: 'File',
      type: 'file',
      description: 'A PDF is best, because every phone can open it. To replace a form, upload the new file here.',
      options: {accept: '.pdf,.doc,.docx,.xls,.xlsx'},
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'updated',
      title: 'Last updated (optional)',
      type: 'date',
      description: "Shown next to the title, e.g. 'PDF · May 2026'.",
    }),
  ],
  orderings: [{title: 'Title', name: 'titleAsc', by: [{field: 'title', direction: 'asc'}]}],
  preview: {
    select: {title: 'title', category: 'category', updated: 'updated', ext: 'file.asset.extension'},
    prepare: ({title, category, updated, ext}) => ({
      title,
      subtitle: [category, ext?.toUpperCase(), updated && `Updated ${formatDate(updated)}`].filter(Boolean).join(' · '),
    }),
  },
})
