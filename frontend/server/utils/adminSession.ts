// AGENT 4 — adminSession.ts
import { createHmac } from 'node:crypto'
import type { H3Event } from 'h3'

export interface AdminSession {
  username: string
  role: 'admin'
  iat: number
  exp: number
}

const COOKIE_NAME = 'admin_session'
const SESSION_TTL_MS = 24 * 60 * 60 * 1000
const SESSION_ROTATION_INTERVAL_MS = 15 * 60 * 1000

function signToken(payload: string, secret: string): string {
  const b64 = Buffer.from(payload, 'utf8').toString('base64url')
  const hmac = createHmac('sha256', secret).update(b64).digest('hex')
  return `${b64}.${hmac}`
}

export function verifyToken(token: string, secret: string): AdminSession | null {
  const dot = token.lastIndexOf('.')
  if (dot === -1) return null

  const b64 = token.slice(0, dot)
  const sig = token.slice(dot + 1)
  const expected = createHmac('sha256', secret).update(b64).digest('hex')

  if (sig.length !== expected.length || !cryptoTimingSafeEqual(sig, expected)) {
    return null
  }

  try {
    const raw = Buffer.from(b64, 'base64url').toString('utf8')
    const session: AdminSession = JSON.parse(raw)
    if (Date.now() > session.exp) return null
    return session
  } catch {
    return null
  }
}

export function createAdminSession(event: H3Event, username: string, secret: string): void {
  const now = Date.now()
  const payload: AdminSession = {
    username,
    role: 'admin',
    iat: now,
    exp: now + SESSION_TTL_MS,
  }
  setAdminSessionCookie(event, payload, secret)
}

function setAdminSessionCookie(event: H3Event, payload: AdminSession, secret: string): void {
  const token = signToken(JSON.stringify(payload), secret)
  const proto = getRequestProtocol(event)

  setCookie(event, COOKIE_NAME, token, {
    httpOnly: true,
    secure: proto === 'https',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_MS / 1000,
  })
}

export function getAdminSession(event: H3Event, secret: string): AdminSession | null {
  const token = getCookie(event, COOKIE_NAME)
  if (!token) return null

  const session = verifyToken(token, secret)
  if (!session) return null

  // Rotate session token if it's older than the rotation interval
  const age = Date.now() - session.iat
  if (age > SESSION_ROTATION_INTERVAL_MS) {
    const rotated: AdminSession = {
      ...session,
      iat: Date.now(),
      exp: Date.now() + SESSION_TTL_MS,
    }
    setAdminSessionCookie(event, rotated, secret)
  }

  return session
}

export function clearAdminSession(event: H3Event): void {
  deleteCookie(event, COOKIE_NAME, { path: '/' })
}

function cryptoTimingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) {
    let diff = a.length ^ b.length
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0)
    }
    return diff === 0
  }
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}
