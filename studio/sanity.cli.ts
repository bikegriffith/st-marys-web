import {defineCliConfig} from 'sanity/cli'
import project from '../sanity.project.json'

export default defineCliConfig({
  api: {projectId: project.projectId, dataset: project.dataset},
  // `npm run deploy` publishes the editor at https://<studioHost>.sanity.studio
  studioHost: project.studioHost,
  deployment: {autoUpdates: true},
})
