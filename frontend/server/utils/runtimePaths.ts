import { existsSync } from 'node:fs'
import { join, resolve, normalize, isAbsolute, relative } from 'node:path'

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

const ALLOWED_DATA_PREFIXES = ['data', 'server'] as const
const TRAVERSAL_PATTERNS = [/\.\.[/\\]/, /~/, /%2e%2e/i, /%00/, /\\0/]

function hasRootMarkers(dir: string): boolean {
  return ROOT_LAYOUTS.some((layout) => layout.every((segments) => existsSync(join(dir, ...segments))))
}

function sanitizeSegments(segments: string[]): string[] {
  const sanitized: string[] = []
  for (const segment of segments) {
    if (!segment) {
      throw new Error('Path segment must not be empty')
    }
    if (
      isAbsolute(segment) ||
      segment.includes('/') ||
      segment.includes('\\') ||
      TRAVERSAL_PATTERNS.some(p => p.test(segment))
    ) {
      throw new Error(`Path traversal detected in segment: ${segment}`)
    }
    sanitized.push(segment)
  }
  return sanitized
}

/** Resolve the frontend root for both dev and packaged production runs. */
export function resolveKioskRoot(): string {
  if (process.env.KIOSK_ROOT) {
    const envRoot = normalize(process.env.KIOSK_ROOT.trim())
    if (TRAVERSAL_PATTERNS.some(p => p.test(envRoot))) {
      throw new Error('KIOSK_ROOT contains path traversal characters')
    }
    return envRoot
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

/** Resolve the writable runtime data root. Defaults to the app root for dev/test. */
export function resolveKioskDataRoot(): string {
  const envRoot = process.env.KIOSK_DATA_ROOT?.trim()
  if (envRoot) {
    const normalized = normalize(envRoot)
    if (TRAVERSAL_PATTERNS.some(p => p.test(normalized))) {
      throw new Error('KIOSK_DATA_ROOT contains path traversal characters')
    }
    return normalized
  }
  return resolveKioskRoot()
}

function shouldUseDataRoot(segments: string[]): boolean {
  return segments.length > 0 && ALLOWED_DATA_PREFIXES.includes(segments[0] as typeof ALLOWED_DATA_PREFIXES[number])
    && (segments[0] !== 'server' || (segments.length > 1 && segments[1] === 'data'))
}

/** Build an absolute path rooted at the frontend runtime or writable data directory.
 *  Rejects any segment containing path traversal patterns. */
export function resolveKioskPath(...segments: string[]): string {
  const sanitized = sanitizeSegments(segments)
  const root = shouldUseDataRoot(sanitized) ? resolveKioskDataRoot() : resolveKioskRoot()
  const resolved = resolve(root, ...sanitized)

  const rootNormalized = normalize(root)
  const rel = relative(rootNormalized, resolved)
  if (rel.startsWith('..') || isAbsolute(rel)) {
    throw new Error(`Path traversal detected: resolved path ${resolved} is outside root ${rootNormalized}`)
  }

  return resolved
}
