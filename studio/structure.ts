import type {StructureResolver} from 'sanity/structure'
import {WarningOutlineIcon} from '@sanity/icons/WarningOutline'
import {CalendarIcon} from '@sanity/icons/Calendar'
import {DocumentsIcon} from '@sanity/icons/Documents'
import {UsersIcon} from '@sanity/icons/Users'
import {HomeIcon} from '@sanity/icons/Home'
import {CogIcon} from '@sanity/icons/Cog'
import {ClipboardIcon} from '@sanity/icons/Clipboard'
import {FILE_CATEGORIES, STAFF_GROUPS} from './schemaTypes/shared'

const API_VERSION = '2025-02-19'

/**
 * The menu office staff see, in the order they use it most.
 */
export const structure: StructureResolver = (S) => {
  const today = new Date().toLocaleDateString('en-CA') // YYYY-MM-DD in the editor's time zone

  return S.list()
    .title('St. Mary website')
    .items([
      S.listItem()
        .title('Alert banner (snow days)')
        .id('alertBanner')
        .icon(WarningOutlineIcon)
        .child(S.document().schemaType('alertBanner').documentId('alertBanner').title('Alert banner')),
      S.divider(),

      S.documentTypeListItem('news').title('News'),

      S.listItem()
        .title('Calendar')
        .icon(CalendarIcon)
        .child(
          S.list()
            .title('Calendar')
            .items([
              S.listItem()
                .title('Coming up')
                .icon(CalendarIcon)
                .child(
                  S.documentList()
                    .title('Coming up')
                    .apiVersion(API_VERSION)
                    .schemaType('calendarEvent')
                    .filter('_type == "calendarEvent" && coalesce(end, start) >= $today')
                    .params({today})
                    .defaultOrdering([{field: 'start', direction: 'asc'}]),
                ),
              S.listItem()
                .title('All dates')
                .icon(CalendarIcon)
                .child(
                  S.documentTypeList('calendarEvent')
                    .title('All dates')
                    .defaultOrdering([{field: 'start', direction: 'asc'}]),
                ),
            ]),
        ),

      S.listItem()
        .title('Forms & documents')
        .icon(DocumentsIcon)
        .child(
          S.list()
            .title('Forms & documents')
            .items([
              ...FILE_CATEGORIES.map((category) =>
                S.listItem()
                  .title(category)
                  .id(category === 'Forms' ? 'forms' : 'policies')
                  .icon(DocumentsIcon)
                  .child(
                    S.documentList()
                      .title(category)
                      .apiVersion(API_VERSION)
                      .schemaType('schoolFile')
                      .filter('_type == "schoolFile" && category == $category')
                      .params({category})
                      .initialValueTemplates([S.initialValueTemplateItem('schoolFile-in-category', {category})])
                      .defaultOrdering([{field: 'title', direction: 'asc'}]),
                  ),
              ),
            ]),
        ),

      S.documentTypeListItem('page').title('Pages'),

      S.listItem()
        .title('Faculty & staff')
        .icon(UsersIcon)
        .child(
          S.list()
            .title('Faculty & staff')
            .items(
              STAFF_GROUPS.map((group) =>
                S.listItem()
                  .title(group)
                  .id(group.toLowerCase().replace(/\s+/g, '-'))
                  .icon(UsersIcon)
                  .child(
                    S.documentList()
                      .title(group)
                      .apiVersion(API_VERSION)
                      .schemaType('staff')
                      .filter('_type == "staff" && group == $group')
                      .params({group})
                      .initialValueTemplates([S.initialValueTemplateItem('staff-in-group', {group})])
                      .defaultOrdering([
                        {field: 'order', direction: 'asc'},
                        {field: 'name', direction: 'asc'},
                      ]),
                  ),
              ),
            ),
        ),

      S.divider(),
      S.listItem()
        .title('Home page')
        .id('home')
        .icon(HomeIcon)
        .child(S.document().schemaType('home').documentId('home').title('Home page')),
      S.listItem()
        .title('School info & links')
        .id('settings')
        .icon(CogIcon)
        .child(S.document().schemaType('settings').documentId('settings').title('School info & links')),

      S.divider(),
      S.listItem()
        .title('Needs attention')
        .id('needs-attention')
        .icon(ClipboardIcon)
        .child(
          S.documentList()
            .title('Has notes for editors')
            .apiVersion(API_VERSION)
            .filter('defined(notes) && notes != ""')
            .defaultOrdering([{field: '_updatedAt', direction: 'desc'}]),
        ),
    ])
}
