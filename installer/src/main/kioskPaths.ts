import { app } from 'electron'
import {
  hasKioskRoot,
  resolveKioskLayoutFromOptions,
  type KioskLayout,
} from './kioskPathResolver'

export function resolveKioskLayout(): KioskLayout {
  return resolveKioskLayoutFromOptions({
    appPath: app.getAppPath(),
    cwd: process.cwd(),
    env: process.env,
    resourcesPath: process.resourcesPath,
    userDataPath: app.getPath('userData'),
  })
}

export { hasKioskRoot, resolveKioskLayoutFromOptions, type KioskLayout }
