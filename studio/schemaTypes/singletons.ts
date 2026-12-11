import {defineArrayMember, defineField, defineType} from 'sanity'
import {HomeIcon} from '@sanity/icons/Home'
import {CogIcon} from '@sanity/icons/Cog'
import {WarningOutlineIcon} from '@sanity/icons/WarningOutline'
import {linkField, photoField} from './shared'

/** One-of-a-kind documents. Each has a fixed ID, so the editor opens it directly. */

export const alertBanner = defineType({
  name: 'alertBanner',
  title: 'Alert banner',
  type: 'document',
  icon: WarningOutlineIcon,
  description: 'A yellow banner at the top of every page, for snow days and early dismissals.',
  fields: [
    defineField({
      name: 'enabled',
      title: 'Show the banner',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'message',
      title: 'Message',
      type: 'string',
      description: "e.g. 'School is closed today because of weather.'",
      validation: (rule) =>
        rule.custom((message, context) =>
          (context.document as {enabled?: boolean} | undefined)?.enabled && !message?.trim()
            ? 'Type a message, or turn the banner off'
            : true,
        ),
    }),
    defineField({name: 'linkLabel', title: 'Link text (optional)', type: 'string'}),
    linkField('linkHref', 'Link address (optional)', 'A page like /calendar, or a full https:// address.'),
    defineField({
      name: 'expires',
      title: 'Hide automatically after',
      type: 'date',
      description: 'The banner disappears after this day, even if you forget to turn it off. Usually today or tomorrow.',
    }),
  ],
  preview: {
    select: {enabled: 'enabled', message: 'message'},
    prepare: ({enabled, message}) => ({title: 'Alert banner', subtitle: enabled ? `On: ${message ?? ''}` : 'Off'}),
  },
})

export const home = defineType({
  name: 'home',
  title: 'Home page',
  type: 'document',
  icon: HomeIcon,
  groups: [
    {name: 'top', title: 'Top section', default: true},
    {name: 'links', title: 'Quick links'},
    {name: 'why', title: 'Why St. Mary'},
    {name: 'admissions', title: 'Admissions'},
    {name: 'support', title: 'Support'},
  ],
  fields: [
    defineField({
      name: 'hero',
      title: 'Top section',
      type: 'object',
      group: 'top',
      options: {collapsible: false},
      fields: [
        defineField({name: 'eyebrow', title: 'Small label', type: 'string'}),
        defineField({name: 'title', title: 'Headline', type: 'string', validation: (rule) => rule.required()}),
        defineField({name: 'intro', title: 'Intro paragraph', type: 'text', rows: 3}),
        photoField({
          name: 'image',
          title: 'Photo',
          required: true,
          description:
            'Also used as the preview picture when someone shares the website. Only use photos of students who have a signed photo release.',
        }),
        defineField({name: 'badgeTitle', title: 'Badge headline', type: 'string'}),
        defineField({name: 'badgeText', title: 'Badge text', type: 'string'}),
      ],
    }),
    defineField({
      name: 'quickLinks',
      title: 'Quick links',
      type: 'array',
      group: 'links',
      validation: (rule) => rule.min(2).max(6),
      of: [
        defineArrayMember({
          type: 'object',
          name: 'quickLink',
          fields: [
            defineField({name: 'label', title: 'Label', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'sub', title: 'Short description', type: 'string'}),
            defineField({
              ...linkField('href', 'Link', 'A page like /calendar, or a full https:// address.'),
              validation: (rule) =>
                rule.required().uri({allowRelative: true, scheme: ['http', 'https', 'mailto', 'tel']}),
            }),
          ],
          preview: {select: {title: 'label', subtitle: 'href'}},
        }),
      ],
    }),
    defineField({
      name: 'pillars',
      title: 'Why St. Mary',
      type: 'object',
      group: 'why',
      options: {collapsible: false},
      fields: [
        defineField({name: 'eyebrow', title: 'Small label', type: 'string'}),
        defineField({name: 'title', title: 'Headline', type: 'string'}),
        defineField({
          name: 'items',
          title: 'Reasons',
          type: 'array',
          validation: (rule) => rule.min(2).max(6),
          of: [
            defineArrayMember({
              type: 'object',
              name: 'pillar',
              fields: [
                defineField({name: 'title', title: 'Title', type: 'string', validation: (rule) => rule.required()}),
                defineField({name: 'body', title: 'Text', type: 'text', rows: 3, validation: (rule) => rule.required()}),
              ],
              preview: {select: {title: 'title', subtitle: 'body'}},
            }),
          ],
        }),
      ],
    }),
    defineField({
      name: 'admissions',
      title: 'Admissions',
      type: 'object',
      group: 'admissions',
      description: "The headline reads “Now enrolling for the … school year”, using “Enrolling for” from School info.",
      options: {collapsible: false},
      fields: [
        defineField({name: 'eyebrow', title: 'Small label', type: 'string'}),
        defineField({name: 'body', title: 'Paragraph', type: 'text', rows: 3}),
        defineField({
          name: 'steps',
          title: 'Steps',
          type: 'array',
          of: [defineArrayMember({type: 'string'})],
          validation: (rule) => rule.min(1).max(5),
        }),
      ],
    }),
    defineField({
      name: 'support',
      title: 'Support section',
      type: 'object',
      group: 'support',
      options: {collapsible: false},
      fields: [
        defineField({name: 'title', title: 'Headline', type: 'string'}),
        defineField({name: 'body', title: 'Paragraph', type: 'text', rows: 3}),
      ],
    }),
  ],
  preview: {prepare: () => ({title: 'Home page'})},
})

export const settings = defineType({
  name: 'settings',
  title: 'School info & links',
  type: 'document',
  icon: CogIcon,
  groups: [
    {name: 'school', title: 'School', default: true},
    {name: 'contact', title: 'Contact'},
    {name: 'links', title: 'Links'},
  ],
  fields: [
    defineField({name: 'schoolName', title: 'School name', type: 'string', group: 'school', validation: (rule) => rule.required()}),
    defineField({name: 'tagline', title: 'Tagline', type: 'string', group: 'school'}),
    defineField({name: 'description', title: 'Description for Google', type: 'text', rows: 3, group: 'school'}),
    defineField({
      name: 'currentSchoolYear',
      title: 'Current school year (e.g. 2026–27)',
      type: 'string',
      group: 'school',
      description: 'Used on the calendar page and in the footer. Update it each August.',
    }),
    defineField({
      name: 'enrollmentYear',
      title: 'Enrolling for (e.g. 2027–28)',
      type: 'string',
      group: 'school',
      description: "Used in the home page's “Now enrolling for the … school year”.",
    }),
    defineField({
      name: 'nondiscrimination',
      title: 'Nondiscrimination statement',
      type: 'text',
      rows: 4,
      group: 'school',
      description: 'Shown at the bottom of every page and on the Accreditation page.',
    }),
    defineField({name: 'founded', title: 'Year founded', type: 'string', group: 'school', hidden: true}),
    defineField({
      name: 'address',
      title: 'Address',
      type: 'object',
      group: 'contact',
      options: {collapsible: false},
      fields: [
        defineField({name: 'street', title: 'Street', type: 'string'}),
        defineField({name: 'city', title: 'City', type: 'string'}),
        defineField({name: 'state', title: 'State', type: 'string'}),
        defineField({name: 'stateCode', title: 'State code', type: 'string', hidden: true}),
        defineField({name: 'zip', title: 'ZIP code', type: 'string'}),
      ],
    }),
    defineField({name: 'phone', title: 'Phone', type: 'string', group: 'contact'}),
    defineField({name: 'email', title: 'Email', type: 'email', group: 'contact'}),
    defineField({
      name: 'officeHours',
      title: 'Office hours',
      type: 'string',
      group: 'contact',
      description: 'Leave blank to hide office hours on the website.',
    }),
    defineField({name: 'schoolDayStart', title: 'Classes begin at', type: 'string', group: 'contact'}),
    defineField({
      name: 'links',
      title: 'Links',
      type: 'object',
      group: 'links',
      options: {collapsible: false},
      fields: [
        linkField('map', 'Google Maps link'),
        linkField('googleClassroom', 'Google Classroom'),
        linkField('parish', 'Parish website'),
        linkField('facebook', 'Facebook'),
        linkField('instagram', 'Instagram'),
        linkField('requestInfo', 'Request information form'),
        linkField('scheduleVisit', 'Schedule a visit form', 'A Google Form, or a page on this site like /contact.'),
        linkField('apply', 'Application form'),
        defineField({
          name: 'give',
          title: 'Online giving page',
          type: 'string',
          description: "Not used on the website yet. Leave '#' until there's an online giving page.",
        }),
      ],
    }),
  ],
  preview: {prepare: () => ({title: 'School info & links'})},
})
