// AGENT 4 — adminAuth.ts
import type { H3Event } from 'h3'
import type { AdminSession } from './adminSession'
import { getAdminSession } from './adminSession'

function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === 'production'
}

function parseAdminCredentials(rawCredentials: unknown): { username: string; pin: string } | null {
  const value = String(rawCredentials || '').trim()
  if (!value) return null

  const separatorIndex = value.indexOf(':')
  if (separatorIndex <= 0 || separatorIndex === value.length - 1) {
    return null
  }

  return {
    username: value.slice(0, separatorIndex).trim(),
    pin: value.slice(separatorIndex + 1).trim(),
  }
}

export function assertAdminAuthConfigured(config: ReturnType<typeof useRuntimeConfig>): { username: string; pin: string } {
  const credentials = parseAdminCredentials(config.adminCredentials)
  const sessionSecret = String(config.adminSessionSecret || '').trim()

  if (!credentials || !credentials.username || !credentials.pin) {
    throw createError({
      statusCode: 503,
      statusMessage: isProductionRuntime()
        ? 'Admin credentials are not configured'
        : 'Set NUXT_ADMIN_CREDENTIALS to enable admin access',
    })
  }

  if (sessionSecret.length < 16) {
    throw createError({
      statusCode: 503,
      statusMessage: isProductionRuntime()
        ? 'Admin session secret is not configured securely'
        : 'Set NUXT_ADMIN_SESSION_SECRET to at least 16 characters',
    })
  }

  return credentials
}

export function requireAdminSession(event: H3Event): AdminSession {
  const config = useRuntimeConfig(event)
  assertAdminAuthConfigured(config)

  const session = getAdminSession(event, String(config.adminSessionSecret || ''))
  if (!session) {
    throw createError({ statusCode: 401, statusMessage: 'Not authenticated' })
  }

  return session
}
