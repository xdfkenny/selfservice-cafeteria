import { createHash, randomUUID } from 'node:crypto'
import type { H3Event } from 'h3'

const IDEMPOTENCY_STORE = new Map<string, {
  result: unknown
  expiresAt: number
}>()

const IDEMPOTENCY_TTL_MS = 5 * 60 * 1000

const COMPLETED_ORDER_IDS = new Set<string>()
const COMPLETED_BALANCE_DELTAS = new Set<string>()

export function generateIdempotencyKey(prefix: string, ...parts: (string | number)[]): string {
  const hash = createHash('sha256')
    .update(parts.map(p => String(p)).join(':'))
    .digest('hex')
    .slice(0, 16)
  return `${prefix}_${hash}`
}

export function generateRequestIdempotencyKey(userId: string, total: number): string {
  return generateIdempotencyKey('checkout', userId, total.toFixed(2), Date.now().toString().slice(0, -2))
}

export function normalizeIdempotencyKey(value: unknown): string | null {
  const raw = Array.isArray(value) ? value[0] : value
  const text = String(raw ?? '').trim()
  if (!text) return null

  const safe = text
    .replace(/[^a-zA-Z0-9:._-]/g, '')
    .slice(0, 120)

  return safe || null
}

export function getRequestIdempotencyKey(event: H3Event, userId: string, total: number, scope = 'checkout'): string {
  const headerKey = normalizeIdempotencyKey(
    getHeader(event, 'Idempotency-Key') ?? getHeader(event, 'X-Idempotency-Key')
  )

  if (headerKey) {
    return generateIdempotencyKey(scope, userId, total.toFixed(2), headerKey)
  }

  return generateRequestIdempotencyKey(userId, total)
}

export function isBalanceDeltaCompleted(key: string): boolean {
  return COMPLETED_BALANCE_DELTAS.has(key)
}

export function markBalanceDeltaCompleted(key: string): void {
  COMPLETED_BALANCE_DELTAS.add(key)
  const timer = setTimeout(() => COMPLETED_BALANCE_DELTAS.delete(key), IDEMPOTENCY_TTL_MS)
  timer.unref?.()
}

export function isOrderCompleted(key: string): boolean {
  return COMPLETED_ORDER_IDS.has(key)
}

export function markOrderCompleted(key: string): void {
  COMPLETED_ORDER_IDS.add(key)
  const timer = setTimeout(() => COMPLETED_ORDER_IDS.delete(key), IDEMPOTENCY_TTL_MS)
  timer.unref?.()
}

export function setIdempotencyResult<T>(key: string, result: T): T {
  IDEMPOTENCY_STORE.set(key, {
    result,
    expiresAt: Date.now() + IDEMPOTENCY_TTL_MS,
  })
  return result
}

export function getIdempotencyResult<T>(key: string): T | null {
  const entry = IDEMPOTENCY_STORE.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    IDEMPOTENCY_STORE.delete(key)
    return null
  }
  return entry.result as T
}
