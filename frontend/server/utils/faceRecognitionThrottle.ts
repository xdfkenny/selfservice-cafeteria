// AGENT 4 — faceRecognitionThrottle.ts
import type { H3Event } from 'h3'

interface FaceRecognitionThrottleState {
  attempts: number[]
  cooldownUntil?: number
}

const FACE_RECOGNITION_WINDOW_MS = 60_000
const FACE_RECOGNITION_MAX_ATTEMPTS = 60
const FACE_RECOGNITION_COOLDOWN_MS = 1_500
const throttleState = new Map<string, FaceRecognitionThrottleState>()

function getThrottleKey(event: H3Event): string {
  return getRequestIP(event, { xForwardedFor: true }) || 'unknown'
}

function pruneState(state: FaceRecognitionThrottleState | undefined, now: number): FaceRecognitionThrottleState {
  return {
    attempts: (state?.attempts || []).filter((timestamp) => now - timestamp < FACE_RECOGNITION_WINDOW_MS),
    cooldownUntil: state?.cooldownUntil,
  }
}

function persistState(key: string, state: FaceRecognitionThrottleState, now: number): void {
  if (state.attempts.length === 0 && (!state.cooldownUntil || state.cooldownUntil <= now)) {
    throttleState.delete(key)
    return
  }

  throttleState.set(key, state)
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

export function assertFaceRecognitionAllowed(event: H3Event): void {
  const now = Date.now()
  const key = getThrottleKey(event)
  const state = pruneState(throttleState.get(key), now)

  if (state.cooldownUntil && state.cooldownUntil > now) {
    persistState(key, state, now)
    throwThrottleError(
      event,
      'Face recognition is cooling down',
      state.cooldownUntil - now,
      'FACE_RECOGNITION_COOLDOWN'
    )
  }

  if (state.attempts.length >= FACE_RECOGNITION_MAX_ATTEMPTS) {
    const retryAfterMs = Math.max(1, FACE_RECOGNITION_WINDOW_MS - (now - state.attempts[0]))
    persistState(key, state, now)
    throwThrottleError(
      event,
      'Face recognition is temporarily rate limited',
      retryAfterMs,
      'FACE_RECOGNITION_RATE_LIMITED'
    )
  }

  state.attempts.push(now)
  state.cooldownUntil = now + FACE_RECOGNITION_COOLDOWN_MS
  persistState(key, state, now)
}
