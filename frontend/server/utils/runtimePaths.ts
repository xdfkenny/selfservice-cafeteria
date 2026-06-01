import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

const ROOT_LAYOUTS = [
  [
    ['nuxt.config.ts'],
    ['server'],
    ['package.json'],
  ],
  [
    ['.output', 'server', 'index.mjs'],
    ['server'],
    ['package.json'],
  ],
  [
    ['runtime-manifest.json'],
    ['server'],
  ],
]

function hasRootMarkers(dir: string): boolean {
  return ROOT_LAYOUTS.some((layout) => layout.every((segments) => existsSync(join(dir, ...segments))))
}

/** Resolve the frontend root for both dev and packaged production runs. */
export function resolveKioskRoot(): string {
  if (process.env.KIOSK_ROOT) {
    return process.env.KIOSK_ROOT
  }

  const cwd = process.cwd()
  const probes = [cwd, resolve(cwd, '..'), resolve(cwd, '..', '..')]

  for (const dir of probes) {
    if (hasRootMarkers(dir)) {
      return dir
    }
  }

  return cwd
}

/** Build an absolute path rooted at the frontend runtime directory. */
export function resolveKioskPath(...segments: string[]): string {
  return join(resolveKioskRoot(), ...segments)
}
