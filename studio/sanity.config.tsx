import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {schemaTypes, SINGLETONS} from './schemaTypes'
import {structure} from './structure'
import project from '../sanity.project.json'

// Singletons can be edited and published, but not duplicated, deleted or created a second time.
const SINGLETON_ACTIONS = new Set(['publish', 'discardChanges', 'restore'])

function Logo() {
  return <img src="/static/emblem.png" alt="" style={{height: '100%', width: 'auto'}} />
}

export default defineConfig({
  name: 'default',
  title: 'St. Mary Catholic School',
  icon: Logo,
  projectId: project.projectId,
  dataset: project.dataset,

  plugins: [structureTool({structure, title: 'Website'})],

  schema: {
    types: schemaTypes,
    templates: (templates) => [
      ...templates.filter(({schemaType}) => !SINGLETONS.has(schemaType)),
      {
        id: 'schoolFile-in-category',
        title: 'Form or document',
        schemaType: 'schoolFile',
        parameters: [{name: 'category', type: 'string'}],
        value: (params: {category: string}) => ({category: params.category}),
      },
      {
        id: 'staff-in-group',
        title: 'Staff member',
        schemaType: 'staff',
        parameters: [{name: 'group', type: 'string'}],
        value: (params: {group: string}) => ({group: params.group}),
      },
    ],
  },

  document: {
    actions: (actions, context) =>
      SINGLETONS.has(context.schemaType)
        ? actions.filter(({action}) => action && SINGLETON_ACTIONS.has(action))
        : actions,
    // The global "+ Create" menu offers only the main types, not the per-category shortcuts.
    newDocumentOptions: (options, {creationContext}) =>
      creationContext.type === 'global'
        ? options.filter(({templateId}) => !['schoolFile-in-category', 'staff-in-group'].includes(templateId))
        : options,
  },
})
