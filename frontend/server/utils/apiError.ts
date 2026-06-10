import type { H3Event } from 'h3'

export interface ApiErrorData {
  code: string
  message: string
  statusCode: number
  details?: Record<string, unknown>
  retryAfterMs?: number
}

const KNOWN_ERROR_CODES = [
  'VALIDATION_ERROR',
  'NOT_FOUND',
  'INSUFFICIENT_BALANCE',
  'CARD_TERMINAL_DISABLED',
  'CARD_TERMINAL_UNAVAILABLE',
  'CARD_PAYMENT_DECLINED',
  'RAW_CARD_DATA_REJECTED',
  'RECEIPT_PRINTER_UNAVAILABLE',
  'P2P_AUTH_FAILED',
  'FACE_RECOGNITION_COOLDOWN',
  'FACE_RECOGNITION_RATE_LIMITED',
  'ADMIN_LOGIN_LOCKED',
  'ADMIN_FACE_ENCODE_COOLDOWN',
  'ADMIN_FACE_ENCODE_RATE_LIMITED',
  'ADMIN_FACE_LIST_COOLDOWN',
  'ADMIN_FACE_LIST_RATE_LIMITED',
  'ADMIN_FACE_DELETE_COOLDOWN',
  'ADMIN_FACE_DELETE_RATE_LIMITED',
  'ADMIN_FACE_MIGRATION_RUNNING',
  'ADMIN_FACE_MIGRATION_COOLDOWN',
  'PIN_VERIFICATION_LOCKED',
  'PIN_INCORRECT',
  'IDEMPOTENCY_REPLAY',
  'ORDER_NOT_FOUND',
  'PRODUCT_NOT_AVAILABLE',
  'FACE_NOT_RECOGNIZED',
  'INTERNAL_ERROR',
] as const

export type KnownErrorCode = typeof KNOWN_ERROR_CODES[number]

export function isKnownErrorCode(code: string): code is KnownErrorCode {
  return KNOWN_ERROR_CODES.includes(code as KnownErrorCode)
}

export function sendApiError(event: H3Event, code: KnownErrorCode, message: string, statusCode: number, details?: Record<string, unknown>): never {
  throw createError({
    statusCode,
    statusMessage: message,
    data: { code, ...(details ? { details } : {}) },
  })
}

export function sendValidationError(event: H3Event, message: string, details?: Record<string, unknown>): never {
  return sendApiError(event, 'VALIDATION_ERROR', message, 400, details)
}

export function sendNotFoundError(event: H3Event, message = 'Resource not found', details?: Record<string, unknown>): never {
  return sendApiError(event, 'NOT_FOUND', message, 404, details)
}

export function sendServerError(event: H3Event, message = 'Internal server error', details?: Record<string, unknown>): never {
  return sendApiError(event, 'INTERNAL_ERROR', message, 500, details)
}

export function sendBalanceError(event: H3Event, message = 'Insufficient balance'): never {
  return sendApiError(event, 'INSUFFICIENT_BALANCE', message, 409)
}

export function sendProductNotAvailableError(event: H3Event, productId: string): never {
  return sendApiError(event, 'PRODUCT_NOT_AVAILABLE', `Product not available: ${productId}`, 400)
}
