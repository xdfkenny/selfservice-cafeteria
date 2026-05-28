// AGENT 1 — p2pAuth.ts
import { createHmac, timingSafeEqual } from 'node:crypto'
import { TOKEN_WINDOW_SECONDS } from 'shared/constants/p2p'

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
  handler: (event: any) => any
): (event: any) => any {
  return defineEventHandler(async (event: any) => {
    const config = useRuntimeConfig(event)
    const secret = (config.p2pSecret as string) || ''

    if (!secret) {
      return handler(event)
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
