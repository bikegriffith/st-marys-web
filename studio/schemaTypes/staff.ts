import {defineField, defineType} from 'sanity'
import {UserIcon} from '@sanity/icons/User'
import {STAFF_GROUPS, notesField, photoField} from './shared'

export const staff = defineType({
  name: 'staff',
  title: 'Staff member',
  type: 'document',
  icon: UserIcon,
  fields: [
    defineField({
      name: 'name',
      title: 'Full name',
      type: 'string',
      description: "As families know them, e.g. 'Mrs. Biasella' or 'Robert Leza Jr.'",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'role',
      title: 'Role',
      type: 'string',
      description: "e.g. 'Third Grade' or 'Principal'",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'group',
      title: 'Group',
      type: 'string',
      options: {list: [...STAFF_GROUPS], layout: 'radio', direction: 'horizontal'},
      initialValue: 'Teachers',
      validation: (rule) => rule.required(),
    }),
    photoField({
      name: 'photo',
      title: 'Photo',
      description: 'A head-and-shoulders photo. Click the crop icon to choose what stays in the frame.',
    }),
    defineField({
      name: 'email',
      title: 'Email (optional)',
      type: 'email',
    }),
    defineField({
      name: 'order',
      title: 'Sort order',
      type: 'number',
      description: 'Lower numbers show first within the group.',
      initialValue: 100,
    }),
    notesField,
  ],
  orderings: [
    {title: 'Sort order', name: 'orderAsc', by: [{field: 'order', direction: 'asc'}, {field: 'name', direction: 'asc'}]},
    {title: 'Name', name: 'nameAsc', by: [{field: 'name', direction: 'asc'}]},
  ],
  preview: {
    select: {title: 'name', role: 'role', group: 'group', media: 'photo'},
    prepare: ({title, role, group, media}) => ({title, subtitle: [role, group].filter(Boolean).join(' · '), media}),
  },
})
