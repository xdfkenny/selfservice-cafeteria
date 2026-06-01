// AGENT 4 — adminSecurityThrottle.ts
import type { H3Event } from 'h3'

interface SlidingWindowState {
  attempts: number[]
  lockedUntil?: number
}

const ADMIN_LOGIN_WINDOW_MS = 15 * 60 * 1000
const ADMIN_LOGIN_MAX_ATTEMPTS = 5
const ADMIN_LOGIN_LOCKOUT_MS = 15 * 60 * 1000

const ADMIN_FACE_ENCODE_WINDOW_MS = 60 * 1000
const ADMIN_FACE_ENCODE_MAX_ATTEMPTS = 12
const ADMIN_FACE_ENCODE_COOLDOWN_MS = 1000

const ADMIN_FACE_LIST_WINDOW_MS = 60 * 1000
const ADMIN_FACE_LIST_MAX_ATTEMPTS = 45
const ADMIN_FACE_LIST_COOLDOWN_MS = 250

const ADMIN_FACE_DELETE_WINDOW_MS = 60 * 1000
const ADMIN_FACE_DELETE_MAX_ATTEMPTS = 12
const ADMIN_FACE_DELETE_COOLDOWN_MS = 500

const ADMIN_FACE_MIGRATION_COOLDOWN_MS = 10 * 1000

const adminLoginState = new Map<string, SlidingWindowState>()
const adminFaceEncodeState = new Map<string, SlidingWindowState>()
const adminFaceListState = new Map<string, SlidingWindowState>()
const adminFaceDeleteState = new Map<string, SlidingWindowState>()

let adminFaceMigrationRunning = false
let adminFaceMigrationCooldownUntil = 0

function getRequestKey(event: H3Event, scope: string): string {
  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  const username = String(event.context.adminSession?.username || '').trim() || 'anonymous'
  return `${scope}:${username}:${ip}`
}

function pruneState(state: SlidingWindowState | undefined, now: number, windowMs: number): SlidingWindowState {
  return {
    attempts: (state?.attempts || []).filter((timestamp) => now - timestamp < windowMs),
    lockedUntil: state?.lockedUntil,
  }
}

function persistState(
  store: Map<string, SlidingWindowState>,
  key: string,
  state: SlidingWindowState,
  now: number
): void {
  if (state.attempts.length === 0 && (!state.lockedUntil || state.lockedUntil <= now)) {
    store.delete(key)
    return
  }

  store.set(key, state)
}

function throwThrottleError(event: H3Event, statusMessage: string, retryAfterMs: number, code: string): never {
  const retryAfterSeconds = Math.max(1, Math.ceil(retryAfterMs / 1000))
  setHeader(event, 'Retry-After', retryAfterSeconds)
  throw createError({
    statusCode: 429,
    statusMessage,
    data: {
      code,
      retryAfterMs,
    },
  })
}

function assertNotLocked(
  event: H3Event,
  store: Map<string, SlidingWindowState>,
  key: string,
  windowMs: number,
  statusMessage: string,
  code: string
): SlidingWindowState {
  const now = Date.now()
  const state = pruneState(store.get(key), now, windowMs)

  if (state.lockedUntil && state.lockedUntil > now) {
    persistState(store, key, state, now)
    throwThrottleError(event, statusMessage, state.lockedUntil - now, code)
  }

  persistState(store, key, state, now)
  return state
}

function assertSlidingCooldownAllowed(
  event: H3Event,
  store: Map<string, SlidingWindowState>,
  key: string,
  options: {
    windowMs: number
    maxAttempts: number
    cooldownMs: number
    cooldownMessage: string
    cooldownCode: string
    rateLimitMessage: string
    rateLimitCode: string
  }
): void {
  const now = Date.now()
  const state = pruneState(store.get(key), now, options.windowMs)

  if (state.lockedUntil && state.lockedUntil > now) {
    persistState(store, key, state, now)
    throwThrottleError(event, options.cooldownMessage, state.lockedUntil - now, options.cooldownCode)
  }

  if (state.attempts.length >= options.maxAttempts) {
    const retryAfterMs = Math.max(1, options.windowMs - (now - state.attempts[0]))
    persistState(store, key, state, now)
    throwThrottleError(event, options.rateLimitMessage, retryAfterMs, options.rateLimitCode)
  }

  state.attempts.push(now)
  state.lockedUntil = now + options.cooldownMs
  persistState(store, key, state, now)
}

export function assertAdminLoginAllowed(event: H3Event): void {
  const key = getRequestKey(event, 'admin-login')
  assertNotLocked(
    event,
    adminLoginState,
    key,
    ADMIN_LOGIN_WINDOW_MS,
    'Admin login is temporarily locked',
    'ADMIN_LOGIN_LOCKED'
  )
}

export function recordFailedAdminLogin(event: H3Event): void {
  const now = Date.now()
  const key = getRequestKey(event, 'admin-login')
  const state = pruneState(adminLoginState.get(key), now, ADMIN_LOGIN_WINDOW_MS)
  state.attempts.push(now)

  if (state.attempts.length >= ADMIN_LOGIN_MAX_ATTEMPTS) {
    state.lockedUntil = now + ADMIN_LOGIN_LOCKOUT_MS
    persistState(adminLoginState, key, state, now)
    throwThrottleError(
      event,
      'Admin login is temporarily locked',
      ADMIN_LOGIN_LOCKOUT_MS,
      'ADMIN_LOGIN_LOCKED'
    )
  }

  persistState(adminLoginState, key, state, now)
}

export function clearAdminLoginThrottle(event: H3Event): void {
  adminLoginState.delete(getRequestKey(event, 'admin-login'))
}

export function assertAdminFaceEncodeAllowed(event: H3Event): void {
  const key = getRequestKey(event, 'admin-face-encode')
  assertSlidingCooldownAllowed(event, adminFaceEncodeState, key, {
    windowMs: ADMIN_FACE_ENCODE_WINDOW_MS,
    maxAttempts: ADMIN_FACE_ENCODE_MAX_ATTEMPTS,
    cooldownMs: ADMIN_FACE_ENCODE_COOLDOWN_MS,
    cooldownMessage: 'Admin face encoding is cooling down',
    cooldownCode: 'ADMIN_FACE_ENCODE_COOLDOWN',
    rateLimitMessage: 'Admin face encoding is temporarily rate limited',
    rateLimitCode: 'ADMIN_FACE_ENCODE_RATE_LIMITED',
  })
}

export function assertAdminFaceListAllowed(event: H3Event): void {
  const key = getRequestKey(event, 'admin-face-list')
  assertSlidingCooldownAllowed(event, adminFaceListState, key, {
    windowMs: ADMIN_FACE_LIST_WINDOW_MS,
    maxAttempts: ADMIN_FACE_LIST_MAX_ATTEMPTS,
    cooldownMs: ADMIN_FACE_LIST_COOLDOWN_MS,
    cooldownMessage: 'Admin face list is cooling down',
    cooldownCode: 'ADMIN_FACE_LIST_COOLDOWN',
    rateLimitMessage: 'Admin face list is temporarily rate limited',
    rateLimitCode: 'ADMIN_FACE_LIST_RATE_LIMITED',
  })
}

export function assertAdminFaceDeleteAllowed(event: H3Event): void {
  const key = getRequestKey(event, 'admin-face-delete')
  assertSlidingCooldownAllowed(event, adminFaceDeleteState, key, {
    windowMs: ADMIN_FACE_DELETE_WINDOW_MS,
    maxAttempts: ADMIN_FACE_DELETE_MAX_ATTEMPTS,
    cooldownMs: ADMIN_FACE_DELETE_COOLDOWN_MS,
    cooldownMessage: 'Admin face deletion is cooling down',
    cooldownCode: 'ADMIN_FACE_DELETE_COOLDOWN',
    rateLimitMessage: 'Admin face deletion is temporarily rate limited',
    rateLimitCode: 'ADMIN_FACE_DELETE_RATE_LIMITED',
  })
}

export function assertAdminFaceMigrationAllowed(event: H3Event): void {
  const now = Date.now()

  if (adminFaceMigrationRunning) {
    throwThrottleError(
      event,
      'Face migration is already running',
      ADMIN_FACE_MIGRATION_COOLDOWN_MS,
      'ADMIN_FACE_MIGRATION_RUNNING'
    )
  }

  if (adminFaceMigrationCooldownUntil > now) {
    throwThrottleError(
      event,
      'Face migration is cooling down',
      adminFaceMigrationCooldownUntil - now,
      'ADMIN_FACE_MIGRATION_COOLDOWN'
    )
  }
}

export function acquireAdminFaceMigration(event: H3Event): () => void {
  assertAdminFaceMigrationAllowed(event)

  adminFaceMigrationRunning = true

  return () => {
    adminFaceMigrationRunning = false
    adminFaceMigrationCooldownUntil = Date.now() + ADMIN_FACE_MIGRATION_COOLDOWN_MS
  }
}
