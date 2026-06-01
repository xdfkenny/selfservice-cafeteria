// AGENT 1 — p2pAuth.ts
import { createHmac, timingSafeEqual } from 'node:crypto'
import type { H3Event } from 'h3'
import { TOKEN_WINDOW_SECONDS } from 'shared/constants/p2p'

function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === 'production'
}

export function hasSecureP2PSecret(secret: string): boolean {
  return secret.trim().length >= 16
}

function computeToken(secret: string, window: number): string {
  return createHmac('sha256', secret)
    .update(String(window))
    .digest('hex')
}

export function generateP2PToken(secret: string): string {
  return computeToken(secret, Math.floor(Date.now() / (TOKEN_WINDOW_SECONDS * 1000)))
}

export function verifyP2PToken(token: string, secret: string): boolean {
  try {
    const currentWindow = Math.floor(Date.now() / (TOKEN_WINDOW_SECONDS * 1000))
    const windows = [currentWindow, currentWindow - 1]

    for (const window of windows) {
      const expected = computeToken(secret, window)
      if (token.length !== expected.length) continue

      const tokenBuf = Buffer.from(token, 'hex')
      const expectedBuf = Buffer.from(expected, 'hex')
      if (tokenBuf.length !== expectedBuf.length) continue

      if (timingSafeEqual(tokenBuf, expectedBuf)) return true
    }

    return false
  } catch {
    return false
  }
}

export function createP2PAuthEventHandler(
  handler: (event: H3Event) => unknown | Promise<unknown>
): ReturnType<typeof defineEventHandler> {
  return defineEventHandler(async (event) => {
    const config = useRuntimeConfig(event)
    const secret = String(config.p2pSecret || '').trim()

    if (!secret) {
      if (isProductionRuntime()) {
        throw createError({
          statusCode: 503,
          statusMessage: 'P2P authentication is not configured',
        })
      }
      return handler(event)
    }

    if (!hasSecureP2PSecret(secret)) {
      throw createError({
        statusCode: 503,
        statusMessage: 'P2P shared secret must be at least 16 characters',
      })
    }

    const token = getHeader(event, 'X-P2P-Token')
    if (!token || !verifyP2PToken(token, secret)) {
      throw createError({
        statusCode: 401,
        statusMessage: 'Unauthorized',
        data: { code: 'P2P_AUTH_FAILED' },
      })
    }

    return handler(event)
  })
}
