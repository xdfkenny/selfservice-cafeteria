import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

export interface KioskLayout {
  appRoot: string
  dataRoot: string
  insightFaceRoot: string
  isPackagedResource: boolean
  nodeEntry: string
  firstRunInstall: string
  pythonRuntimeRoot: string
  smokeTest: string
  launchUrl: string
}

export interface KioskLayoutResolverOptions {
  appPath: string
  cwd: string
  env?: NodeJS.ProcessEnv
  exists?: (path: string) => boolean
  resourcesPath: string
  userDataPath: string
}

export function hasKioskRoot(candidate: string, exists: (path: string) => boolean = existsSync): boolean {
  return exists(join(candidate, 'scripts', 'start-production.mjs'))
    && exists(join(candidate, 'package.json'))
}

export function resolveKioskLayoutFromOptions(options: KioskLayoutResolverOptions): KioskLayout {
  const env = options.env ?? process.env
  const exists = options.exists ?? existsSync
  const envRoot = env.KIOSK_ROOT?.trim()
  const resourceRoot = join(options.resourcesPath, 'kiosk')
  const asarSiblingRoot = join(options.appPath, '..', 'kiosk')
  const probes = [
    { root: envRoot, packaged: false },
    { root: resourceRoot, packaged: true },
    { root: asarSiblingRoot, packaged: true },
    { root: resolve(options.cwd, 'frontend'), packaged: false },
    { root: resolve(options.cwd), packaged: false },
  ].filter((probe): probe is { root: string; packaged: boolean } => Boolean(probe.root))

  const fallbackProbe = probes[0] || { root: resolve(options.cwd), packaged: false }
  const selected = probes.find((probe) => hasKioskRoot(probe.root, exists)) || fallbackProbe
  const appRoot = selected.root
  const dataRoot = env.KIOSK_DATA_ROOT?.trim()
    || join(options.userDataPath, 'runtime')
  const insightFaceRoot = env.KIOSK_INSIGHTFACE_ROOT?.trim()
    || join(appRoot, 'models', 'insightface')
  const port = env.NITRO_PORT || env.PORT || '3000'

  return {
    appRoot,
    dataRoot,
    insightFaceRoot,
    isPackagedResource: selected.packaged,
    nodeEntry: join(appRoot, 'scripts', 'start-production.mjs'),
    firstRunInstall: join(appRoot, 'scripts', 'first-run-install.mjs'),
    pythonRuntimeRoot: join(appRoot, 'runtimes', 'python', 'base'),
    smokeTest: join(options.appPath, '..', 'scripts', 'smoke-test.ps1'),
    launchUrl: `http://localhost:${port}`,
  }
}
