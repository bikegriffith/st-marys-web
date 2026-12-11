import {defineField, defineType} from 'sanity'
import {CalendarIcon} from '@sanity/icons/Calendar'
import {formatDate} from './shared'

export const calendarEvent = defineType({
  name: 'calendarEvent',
  title: 'Calendar date',
  type: 'document',
  icon: CalendarIcon,
  description: 'Every date is all-day. Put times in “Details”.',
  fields: [
    defineField({
      name: 'title',
      title: 'What',
      type: 'string',
      description: "e.g. 'No School' or 'Report cards distributed'",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'start',
      title: 'Date',
      type: 'date',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'end',
      title: 'Last day (only for breaks and other multi-day events)',
      type: 'date',
      validation: (rule) =>
        rule.custom((end, context) => {
          const start = (context.document as {start?: string} | undefined)?.start
          if (end && start && end < start) return 'The last day has to be on or after the first day'
          return true
        }),
    }),
    defineField({
      name: 'note',
      title: 'Details (optional)',
      type: 'string',
      description: "e.g. '6:00 p.m.' or 'Teacher Records Day'",
    }),
  ],
  orderings: [
    {title: 'Date', name: 'startAsc', by: [{field: 'start', direction: 'asc'}]},
    {title: 'Date, newest first', name: 'startDesc', by: [{field: 'start', direction: 'desc'}]},
  ],
  preview: {
    select: {title: 'title', start: 'start', end: 'end', note: 'note'},
    prepare: ({title, start, end, note}) => ({
      title,
      subtitle: [end && end !== start ? `${formatDate(start)} – ${formatDate(end)}` : formatDate(start), note]
        .filter(Boolean)
        .join(' · '),
    }),
  },
})
