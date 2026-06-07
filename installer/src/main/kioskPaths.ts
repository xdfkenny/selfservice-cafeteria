import { app } from 'electron'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

export interface KioskLayout {
  appRoot: string
  dataRoot: string
  nodeEntry: string
  firstRunInstall: string
  smokeTest: string
  launchUrl: string
}

function hasKioskRoot(candidate: string): boolean {
  return existsSync(join(candidate, 'scripts', 'start-production.mjs'))
    && existsSync(join(candidate, 'package.json'))
}

export function resolveKioskLayout(): KioskLayout {
  const envRoot = process.env.KIOSK_APP_ROOT?.trim()
  const resourceRoot = process.resourcesPath
  const probes = [
    envRoot,
    join(resourceRoot, 'kiosk'),
    join(app.getAppPath(), '..', 'kiosk'),
    resolve(process.cwd(), 'frontend'),
    resolve(process.cwd()),
  ].filter(Boolean) as string[]

  const appRoot = probes.find(hasKioskRoot) || probes[0]
  const dataRoot = process.env.KIOSK_DATA_ROOT?.trim()
    || join(app.getPath('userData'), 'runtime')
  const port = process.env.NITRO_PORT || process.env.PORT || '3000'

  return {
    appRoot,
    dataRoot,
    nodeEntry: join(appRoot, 'scripts', 'start-production.mjs'),
    firstRunInstall: join(appRoot, 'scripts', 'first-run-install.mjs'),
    smokeTest: join(app.getAppPath(), '..', 'scripts', 'smoke-test.ps1'),
    launchUrl: `http://localhost:${port}`,
  }
}
