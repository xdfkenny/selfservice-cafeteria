import { defineNitroPlugin } from 'nitropack/runtime/plugin'
import { setHeader } from 'h3'
import type { H3Event } from 'h3'

const PUBLIC_ROUTE_PREFIXES = ['/api/products', '/api/auth', '/api/orders', '/api/user', '/api/announcements', '/api/payments']
const ADMIN_ROUTE_PREFIX = '/api/admin'
const P2P_ROUTE_PREFIX = '/api/p2p'

type ErrorNormalizerHooks = {
  hook: (
    name: 'error',
    callback: (error: Record<string, unknown>, context: { event?: H3Event }) => void,
  ) => void
}

type PathCapableEvent = H3Event & { path?: string }

export default defineNitroPlugin((nitroApp) => {
  const hooks = (nitroApp as { hooks?: ErrorNormalizerHooks }).hooks

  hooks?.hook('error', (error, context) => {
    const event = context?.event as PathCapableEvent | undefined
    if (!event) return

    const pathname = event.path || ''
    const isApiRoute = PUBLIC_ROUTE_PREFIXES.some(p => pathname.startsWith(p))
      || pathname.startsWith(ADMIN_ROUTE_PREFIX)
      || pathname.startsWith(P2P_ROUTE_PREFIX)

    if (!isApiRoute) return

    const statusCode = (error.statusCode as number) || 500
    const statusMessage = (error.statusMessage as string) || 'Internal server error'
    const data = error.data as Record<string, unknown> | undefined

    const normalizedData: Record<string, unknown> = {
      code: (data?.code as string) || getDefaultCode(statusCode),
      message: statusMessage,
      statusCode,
    }

    if (data?.retryAfterMs) {
      normalizedData.retryAfterMs = data.retryAfterMs
      const retryAfter = Math.max(1, Math.ceil(Number(data.retryAfterMs) / 1000))
      setHeader(event, 'Retry-After', retryAfter)
    }

    if (data?.details) {
      normalizedData.details = data.details
    }

    if (statusCode === 429 && !data?.code) {
      normalizedData.code = 'RATE_LIMITED'
    }

    error.data = normalizedData
    error.fatal = false
  })
})

function getDefaultCode(statusCode: number): string {
  switch (statusCode) {
    case 400: return 'VALIDATION_ERROR'
    case 401: return 'UNAUTHORIZED'
    case 402: return 'PAYMENT_REQUIRED'
    case 403: return 'FORBIDDEN'
    case 404: return 'NOT_FOUND'
    case 409: return 'CONFLICT'
    case 422: return 'VALIDATION_ERROR'
    case 429: return 'RATE_LIMITED'
    case 503: return 'SERVICE_UNAVAILABLE'
    default: return 'INTERNAL_ERROR'
  }
}
