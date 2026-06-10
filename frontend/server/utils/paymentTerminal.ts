import type { H3Event } from 'h3'
import type { PaymentReference } from 'shared/types'
import { createHash } from 'node:crypto'
import { getUnifiedHardwareConfig, withRetry } from './hardwareConfig'

type TerminalDriverName = 'disabled' | 'mock' | 'transbank-pos'
type TerminalMode = 'integrado' | 'autoservicio'

interface PaymentTerminalConfig {
  enabled: boolean
  driver: TerminalDriverName
  mode: TerminalMode
  port: string
  baudRate?: number
  autoconnect: boolean
  timeoutMs: number
  amountMultiplier: number
  loadKeysOnConnect: boolean
  mockApprove: boolean
  mockApprovalCode: string
}

interface RuntimePaymentTerminalConfig {
  verifonePosEnabled?: unknown
  verifonePosDriver?: unknown
  verifonePosMode?: unknown
  verifonePosPort?: unknown
  verifonePosBaudRate?: unknown
  verifonePosAutoconnect?: unknown
  verifonePosTimeoutMs?: unknown
  verifonePosAmountMultiplier?: unknown
  verifonePosLoadKeysOnConnect?: unknown
  verifonePosMockApprove?: unknown
  verifonePosMockApprovalCode?: unknown
}

interface TerminalStatus {
  available: boolean
  driver: TerminalDriverName
  connected: boolean
  port?: string
  message?: string
}

interface TerminalSaleRequest {
  total: number
  ticket: string
}

interface RawTerminalSaleResponse {
  successful?: boolean
  responseCode?: unknown
  responseMessage?: unknown
  commerceCode?: unknown
  terminalId?: unknown
  ticket?: unknown
  authorizationCode?: unknown
  amount?: unknown
  last4Digits?: unknown
  operationNumber?: unknown
  cardType?: unknown
  cardBrand?: unknown
  accountingDate?: unknown
}

const CARD_GUEST_USER_ID = 'card-terminal'
const MAX_POS_AMOUNT = 999_999_999
const SENSITIVE_PAYMENT_KEYS = new Set([
  'account',
  'accountnumber',
  'card',
  'cardnumber',
  'cvv',
  'cvc',
  'emv',
  'expiry',
  'expmonth',
  'expyear',
  'magstripe',
  'pan',
  'pin',
  'pinblock',
  'securitycode',
  'track',
  'track1',
  'track2',
  'track3',
])

let saleQueue: Promise<unknown> = Promise.resolve()
let transbankPos: any | null = null

function isTruthy(value: unknown): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value !== 0
  if (typeof value === 'string') return ['1', 'true', 'yes', 'on'].includes(value.trim().toLowerCase())
  return false
}

function parsePositiveInteger(value: unknown, fallback: number): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback
}

function optionalPositiveInteger(value: unknown): number | undefined {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : undefined
}

function normalizeDriverName(value: unknown): TerminalDriverName {
  const normalized = String(value || '').trim().toLowerCase()
  if (normalized === 'mock') return 'mock'
  if (normalized === 'transbank' || normalized === 'transbank-pos' || normalized === 'verifone') return 'transbank-pos'
  return 'disabled'
}

function normalizeMode(value: unknown): TerminalMode {
  return String(value || '').trim().toLowerCase() === 'autoservicio' ? 'autoservicio' : 'integrado'
}

function normalizeSafeText(value: unknown, maxLength: number): string | undefined {
  if (value === null || value === undefined) return undefined
  const normalized = String(value)
    .replace(/[^\w .:-]/g, '')
    .trim()
    .slice(0, maxLength)
  return normalized || undefined
}

function normalizeLast4(value: unknown): string | undefined {
  if (value === null || value === undefined || value === '') return undefined
  const digits = String(value).replace(/\D/g, '').slice(-4)
  return digits.length === 4 ? digits : undefined
}

function normalizeInteger(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.floor(parsed) : undefined
}

function hasUnifiedPosEnv(env: NodeJS.ProcessEnv = process.env): boolean {
  return Object.keys(env).some(key => key.startsWith('KIOSK_HARDWARE_POS_'))
}

function getConfig(event: H3Event): PaymentTerminalConfig {
  const runtimeConfig = useRuntimeConfig(event) as RuntimePaymentTerminalConfig
  const unified = getUnifiedHardwareConfig(process.env)
  const preferUnified = hasUnifiedPosEnv(process.env)
  const driver = normalizeDriverName(preferUnified ? unified.pos.driver : (runtimeConfig.verifonePosDriver || unified.pos.driver))

  return {
    enabled: !preferUnified && runtimeConfig.verifonePosEnabled !== undefined
      ? isTruthy(runtimeConfig.verifonePosEnabled)
      : unified.pos.enabled,
    driver,
    mode: normalizeMode(preferUnified ? unified.pos.mode : (runtimeConfig.verifonePosMode || unified.pos.mode)),
    port: String(preferUnified ? unified.pos.port : (runtimeConfig.verifonePosPort || unified.pos.port)).trim(),
    baudRate: preferUnified
      ? unified.pos.baudRate
      : optionalPositiveInteger(runtimeConfig.verifonePosBaudRate) ?? unified.pos.baudRate,
    autoconnect: !preferUnified && runtimeConfig.verifonePosAutoconnect !== undefined
      ? isTruthy(runtimeConfig.verifonePosAutoconnect)
      : unified.pos.autoconnect,
    timeoutMs: preferUnified ? unified.pos.timeoutMs : parsePositiveInteger(runtimeConfig.verifonePosTimeoutMs, unified.pos.timeoutMs),
    amountMultiplier: preferUnified ? unified.pos.amountMultiplier : parsePositiveInteger(runtimeConfig.verifonePosAmountMultiplier, unified.pos.amountMultiplier),
    loadKeysOnConnect: !preferUnified && runtimeConfig.verifonePosLoadKeysOnConnect !== undefined
      ? isTruthy(runtimeConfig.verifonePosLoadKeysOnConnect)
      : unified.pos.loadKeysOnConnect,
    mockApprove: !preferUnified && runtimeConfig.verifonePosMockApprove !== undefined
      ? !['0', 'false', 'no'].includes(String(runtimeConfig.verifonePosMockApprove).trim().toLowerCase())
      : unified.pos.mockApprove,
    mockApprovalCode: String(preferUnified ? unified.pos.mockApprovalCode : (runtimeConfig.verifonePosMockApprovalCode || unified.pos.mockApprovalCode)).trim(),
  }
}

export function getCardTerminalGuestUserId(): string {
  return CARD_GUEST_USER_ID
}

export function buildTerminalTicket(seed: number | string = Date.now()): string {
  const numericSeed = typeof seed === 'string'
    ? Number.parseInt(createHash('sha256').update(seed).digest('hex').slice(0, 10), 16)
    : Number.isFinite(seed)
      ? Math.abs(Math.floor(seed))
      : Date.now()
  return String(numericSeed % 1_000_000).padStart(6, '0')
}

export function assertNoSensitiveCardData(payload: unknown): void {
  const stack: unknown[] = [payload]

  while (stack.length) {
    const value = stack.pop()
    if (!value || typeof value !== 'object') continue

    if (Array.isArray(value)) {
      stack.push(...value)
      continue
    }

    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      const normalizedKey = key.replace(/[^a-z0-9]/gi, '').toLowerCase()
      if (SENSITIVE_PAYMENT_KEYS.has(normalizedKey)) {
        throw createError({
          statusCode: 400,
          statusMessage: 'Raw card data must never be sent to the kiosk API',
          data: { code: 'RAW_CARD_DATA_REJECTED' },
        })
      }
      stack.push(child)
    }
  }
}

export function toTerminalAmount(total: number, amountMultiplier: number): number {
  if (!Number.isFinite(total) || total <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'Payment amount must be greater than zero' })
  }

  const amount = Math.round(total * amountMultiplier)
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > MAX_POS_AMOUNT) {
    throw createError({ statusCode: 400, statusMessage: 'Payment amount is outside terminal limits' })
  }

  return amount
}

export function sanitizeTerminalSaleResponse(
  rawResponse: RawTerminalSaleResponse,
  provider: string,
): PaymentReference {
  const responseCode = normalizeInteger(rawResponse.responseCode)
  const approved = rawResponse.successful === true || responseCode === 0
  const operationNumber = normalizeSafeText(rawResponse.operationNumber, 32)
  const ticket = normalizeSafeText(rawResponse.ticket, 12)

  return {
    provider,
    status: approved ? 'approved' : 'declined',
    transactionId: operationNumber || ticket || `terminal-${Date.now()}`,
    operationNumber,
    ticket,
    authorizationCode: normalizeSafeText(rawResponse.authorizationCode, 24),
    responseCode,
    responseMessage: normalizeSafeText(rawResponse.responseMessage, 120),
    terminalId: normalizeSafeText(rawResponse.terminalId, 32),
    commerceCode: normalizeSafeText(rawResponse.commerceCode, 32),
    amount: normalizeInteger(rawResponse.amount),
    last4: normalizeLast4(rawResponse.last4Digits),
    cardBrand: normalizeSafeText(rawResponse.cardBrand, 32),
    cardType: normalizeSafeText(rawResponse.cardType, 32),
    accountingDate: normalizeSafeText(rawResponse.accountingDate, 16),
    processedAt: new Date().toISOString(),
  }
}

async function withTerminalLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = saleQueue.then(fn, fn)
  saleQueue = next.catch(() => undefined)
  return next
}

async function ensureTransbankPos(config: PaymentTerminalConfig): Promise<any> {
  if (transbankPos?.isConnected?.()) {
    return transbankPos
  }

  const importer = new Function('specifier', 'return import(specifier)') as (specifier: string) => Promise<any>
  const sdkModule = await importer('transbank-pos-sdk')
  const sdk = sdkModule.default || sdkModule
  const PosClass = config.mode === 'autoservicio' ? sdk.POSAutoservicio : sdk.POSIntegrado

  if (typeof PosClass !== 'function') {
    throw createError({ statusCode: 500, statusMessage: 'Transbank POS SDK is not available' })
  }

  const pos = new PosClass()
  pos.setDebug?.(false)
  pos.posTimeout = config.timeoutMs

  if (config.port) {
    await pos.connect(config.port, config.baudRate)
  } else if (config.autoconnect) {
    const connectedPort = await pos.autoconnect(config.baudRate)
    if (!connectedPort) {
      throw createError({ statusCode: 503, statusMessage: 'No POS terminal was found on the serial ports' })
    }
  } else {
    throw createError({ statusCode: 503, statusMessage: 'VERIFONE_POS_PORT or VERIFONE_POS_AUTOCONNECT=true is required' })
  }

  if (config.loadKeysOnConnect) {
    const keyResponse = await pos.loadKeys()
    if (!keyResponse?.successful) {
      throw createError({ statusCode: 503, statusMessage: 'The POS terminal did not accept key loading' })
    }
  }

  transbankPos = pos
  return transbankPos
}

async function runMockSale(config: PaymentTerminalConfig, request: TerminalSaleRequest): Promise<PaymentReference> {
  const amount = toTerminalAmount(request.total, config.amountMultiplier)
  const responseCode = config.mockApprove ? 0 : 1

  return sanitizeTerminalSaleResponse({
    successful: config.mockApprove,
    responseCode,
    responseMessage: config.mockApprove ? 'Approved by mock terminal' : 'Declined by mock terminal',
    ticket: request.ticket,
    authorizationCode: config.mockApprove ? config.mockApprovalCode : undefined,
    amount,
    last4Digits: config.mockApprove ? '4242' : undefined,
    operationNumber: `mock-${request.ticket}`,
    cardType: 'mock',
    cardBrand: 'mock',
    terminalId: 'mock-terminal',
    commerceCode: 'mock-commerce',
  }, 'mock-verifone')
}

async function runTransbankSale(config: PaymentTerminalConfig, request: TerminalSaleRequest): Promise<PaymentReference> {
  const amount = toTerminalAmount(request.total, config.amountMultiplier)
  const pos = await ensureTransbankPos(config)
  const response = await pos.sale(amount, request.ticket, false)
  return sanitizeTerminalSaleResponse(response, 'transbank-pos')
}

export async function getPaymentTerminalStatus(event: H3Event): Promise<TerminalStatus> {
  const config = getConfig(event)
  if (!config.enabled || config.driver === 'disabled') {
    return {
      available: false,
      driver: config.driver,
      connected: false,
      message: 'Card terminal is disabled',
    }
  }

  if (config.driver === 'mock') {
    return {
      available: true,
      driver: 'mock',
      connected: true,
      port: 'mock',
    }
  }

  return {
    available: true,
    driver: 'transbank-pos',
    connected: Boolean(transbankPos?.isConnected?.()),
    port: normalizeSafeText(transbankPos?.getConnectedPort?.()?.path || transbankPos?.getConnectedPort?.(), 120),
  }
}

export async function runPaymentTerminalSale(event: H3Event, request: TerminalSaleRequest): Promise<PaymentReference> {
  const config = getConfig(event)
  if (!config.enabled || config.driver === 'disabled') {
    throw createError({
      statusCode: 503,
      statusMessage: 'Card terminal is not enabled',
      data: { code: 'CARD_TERMINAL_DISABLED' },
    })
  }

  return withTerminalLock(async () => {
    try {
      return await withRetry(async () => {
        if (config.driver === 'mock') {
          return await runMockSale(config, request)
        }
        return await runTransbankSale(config, request)
      }, getUnifiedHardwareConfig(process.env).retry, 'POS', (error) => !('statusCode' in error))
    } catch (error: any) {
      if (error?.statusCode) {
        throw error
      }
      transbankPos = null
      throw createError({
        statusCode: 503,
        statusMessage: 'Card terminal is unavailable',
        data: { code: 'CARD_TERMINAL_UNAVAILABLE' },
      })
    }
  })
}

export async function refundPaymentReference(event: H3Event, reference: PaymentReference): Promise<boolean> {
  const config = getConfig(event)
  if (!config.enabled || config.driver !== 'transbank-pos' || !reference.operationNumber) {
    return false
  }

  try {
    const pos = await ensureTransbankPos(config)
    const result = await pos.refund(reference.operationNumber)
    return result?.successful === true
  } catch {
    return false
  }
}
