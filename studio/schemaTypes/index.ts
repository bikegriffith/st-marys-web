import {blockContent} from './shared'
import {news} from './news'
import {page} from './page'
import {staff} from './staff'
import {calendarEvent} from './calendarEvent'
import {schoolFile} from './schoolFile'
import {alertBanner, home, settings} from './singletons'

export const schemaTypes = [news, calendarEvent, schoolFile, page, staff, home, settings, alertBanner, blockContent]

/** Document types with exactly one document, opened directly from the menu. The ID matches the type name. */
export const SINGLETONS = new Set(['home', 'settings', 'alertBanner'])
