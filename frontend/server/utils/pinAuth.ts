// AGENT 4 — pinAuth.ts
import type { H3Event } from 'h3'
import { KIOSK_CONFIG } from 'shared/constants'
import { getAndinoPrototypePin, isAndinoPrototypeUser } from './andino'
import { readFaceRecords } from './faceDb'
import { verifyPinHash } from './pin'

interface PinAttemptState {
  attempts: number
  lockedUntil?: number
}

export interface PinVerificationResult {
  valid: boolean
  locked: boolean
  attempts: number
  remainingAttempts: number
  maxAttempts: number
  lockedUntil?: number
}

const PIN_LOCKOUT_MS = 5 * 60 * 1000
const attemptState = new Map<string, PinAttemptState>()

function normalizeUserId(userId: string): string {
  return String(userId).trim()
}

function getPinAttemptKey(event: H3Event, userId: string): string {
  const normalizedUserId = normalizeUserId(userId)
  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  return `${normalizedUserId}:${ip}`
}

function buildResult(state: PinAttemptState, maxAttempts: number): PinVerificationResult {
  return {
    valid: false,
    locked: Boolean(state.lockedUntil && state.lockedUntil > Date.now()),
    attempts: Math.min(state.attempts, maxAttempts),
    remainingAttempts: Math.max(0, maxAttempts - state.attempts),
    maxAttempts,
    lockedUntil: state.lockedUntil,
  }
}

async function verifyPinAgainstUser(event: H3Event, userId: string, pin: string): Promise<boolean> {
  if (isAndinoPrototypeUser(event, userId)) {
    const prototypePin = getAndinoPrototypePin(event)
    if (!prototypePin) {
      throw createError({ statusCode: 500, statusMessage: 'ANDINO_PROTOTYPE_PIN is not configured' })
    }
    return pin === prototypePin
  }

  const faceRecord = (await readFaceRecords()).find((record) => record.userId === normalizeUserId(userId))
  if (!faceRecord) {
    throw createError({ statusCode: 404, statusMessage: 'User not found' })
  }

  return verifyPinHash(pin, faceRecord.pinHash)
}

export async function verifyUserPin(event: H3Event, userId: string, pin: string): Promise<PinVerificationResult> {
  const maxAttempts = KIOSK_CONFIG.maxPinAttempts
  const key = getPinAttemptKey(event, userId)
  const now = Date.now()
  const currentState = attemptState.get(key)

  if (currentState?.lockedUntil && currentState.lockedUntil > now) {
    const lockedState: PinAttemptState = {
      attempts: maxAttempts,
      lockedUntil: currentState.lockedUntil,
    }
    attemptState.set(key, lockedState)
    return buildResult(lockedState, maxAttempts)
  }

  const isValid = await verifyPinAgainstUser(event, userId, pin)
  if (isValid) {
    attemptState.delete(key)
    return {
      valid: true,
      locked: false,
      attempts: 0,
      remainingAttempts: maxAttempts,
      maxAttempts,
    }
  }

  const nextAttempts = (currentState?.attempts || 0) + 1
  if (nextAttempts >= maxAttempts) {
    const lockedState: PinAttemptState = {
      attempts: maxAttempts,
      lockedUntil: now + PIN_LOCKOUT_MS,
    }
    attemptState.set(key, lockedState)
    return buildResult(lockedState, maxAttempts)
  }

  const nextState: PinAttemptState = { attempts: nextAttempts }
  attemptState.set(key, nextState)
  return buildResult(nextState, maxAttempts)
}
