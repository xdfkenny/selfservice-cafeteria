import { z } from 'zod'
import { getUnifiedHardwareConfig } from './hardwareConfig'

type EnvMap = Record<string, string | undefined>

const TRUTHY = new Set(['1', 'true', 'yes', 'on'])
const FALSY = new Set(['0', 'false', 'no', 'off', ''])

const emptyToUndefined = (value: unknown) => value === '' ? undefined : value
const optionalString = z.preprocess(emptyToUndefined, z.string().optional())
const optionalPortSchema = z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(65535).optional())
const optionalPositiveIntSchema = z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional())
const optionalLogLevelSchema = z.preprocess(
  emptyToUndefined,
  z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'silent']).optional(),
)
const optionalPosModeSchema = z.preprocess(emptyToUndefined, z.enum(['integrado', 'autoservicio']).optional())

const envSchema = z.object({
  NODE_ENV: z.string().optional(),
  NUXT_PUBLIC_PRODUCT_SERVICE_MODE: z.enum(['local', 'api']).default('local'),
  ANDINO_BASE_URL: z.url().default('https://andinoapp.com'),
  ANDINO_ACCESS_TOKEN: optionalString,
  ANDINO_SCHOOL_ID: optionalString,
  ANDINO_PROTOTYPE_USER_ID: optionalString,
  ANDINO_PROTOTYPE_PIN: optionalString,
  NUXT_ADMIN_CREDENTIALS: optionalString,
  NUXT_ADMIN_SESSION_SECRET: optionalString,
  P2P_ENABLED: optionalString,
  NUXT_PUBLIC_P2P_ENABLED: optionalString,
  P2P_SHARED_SECRET: optionalString,
  NUXT_P2P_SECRET: optionalString,
  NITRO_PORT: optionalPortSchema,
  PORT: optionalPortSchema,
  P2P_PORT: optionalPortSchema,
  KIOSK_HARDWARE_POS_ENABLED: optionalString,
  KIOSK_HARDWARE_POS_DRIVER: optionalString,
  KIOSK_HARDWARE_POS_MODE: optionalPosModeSchema,
  KIOSK_HARDWARE_POS_PORT: optionalString,
  KIOSK_HARDWARE_POS_BAUD_RATE: optionalPositiveIntSchema,
  KIOSK_HARDWARE_POS_AUTOCONNECT: optionalString,
  KIOSK_HARDWARE_POS_TIMEOUT_MS: optionalPositiveIntSchema,
  KIOSK_HARDWARE_POS_AMOUNT_MULTIPLIER: optionalPositiveIntSchema,
  KIOSK_HARDWARE_POS_LOAD_KEYS_ON_CONNECT: optionalString,
  KIOSK_HARDWARE_POS_MOCK_APPROVE: optionalString,
  KIOSK_HARDWARE_POS_MOCK_APPROVAL_CODE: optionalString,
  VERIFONE_POS_ENABLED: optionalString,
  VERIFONE_POS_DRIVER: optionalString,
  VERIFONE_POS_MODE: optionalPosModeSchema,
  VERIFONE_POS_PORT: optionalString,
  VERIFONE_POS_BAUD_RATE: optionalPositiveIntSchema,
  VERIFONE_POS_AUTOCONNECT: optionalString,
  VERIFONE_POS_TIMEOUT_MS: optionalPositiveIntSchema,
  VERIFONE_POS_AMOUNT_MULTIPLIER: optionalPositiveIntSchema,
  VERIFONE_POS_LOAD_KEYS_ON_CONNECT: optionalString,
  VERIFONE_POS_MOCK_APPROVE: optionalString,
  VERIFONE_POS_MOCK_APPROVAL_CODE: optionalString,
  KIOSK_HARDWARE_PRINTER_ENABLED: optionalString,
  KIOSK_HARDWARE_PRINTER_DRIVER: optionalString,
  KIOSK_HARDWARE_PRINTER_NAME: optionalString,
  KIOSK_HARDWARE_PRINTER_PORT: optionalString,
  KIOSK_HARDWARE_PRINTER_HOST: optionalString,
  KIOSK_HARDWARE_PRINTER_TCP_PORT: optionalPortSchema,
  KIOSK_HARDWARE_PRINTER_OUTPUT_PATH: optionalString,
  KIOSK_HARDWARE_PRINTER_COMMAND: optionalString,
  KIOSK_HARDWARE_PRINTER_COMMAND_ARGS: optionalString,
  KIOSK_HARDWARE_PRINTER_HELPER_PATH: optionalString,
  KIOSK_HARDWARE_PRINTER_TIMEOUT_MS: optionalPositiveIntSchema,
  KIOSK_RECEIPT_PRINTER_ENABLED: optionalString,
  KIOSK_RECEIPT_PRINTER_DRIVER: optionalString,
  KIOSK_RECEIPT_PRINTER_NAME: optionalString,
  KIOSK_RECEIPT_PRINTER_PORT: optionalString,
  KIOSK_RECEIPT_PRINTER_HOST: optionalString,
  KIOSK_RECEIPT_PRINTER_TCP_PORT: optionalPortSchema,
  KIOSK_RECEIPT_PRINTER_OUTPUT_PATH: optionalString,
  KIOSK_RECEIPT_PRINTER_COMMAND: optionalString,
  KIOSK_RECEIPT_PRINTER_COMMAND_ARGS: optionalString,
  KIOSK_RECEIPT_PRINTER_HELPER_PATH: optionalString,
  KIOSK_RECEIPT_PRINTER_TIMEOUT_MS: optionalPositiveIntSchema,
  ESCPOS_SPOOLER_HELPER_PATH: optionalString,
  ESC_POS_SPOOLER_HELPER_PATH: optionalString,
  KIOSK_HARDWARE_RETRY_MAX_ATTEMPTS: optionalPositiveIntSchema,
  KIOSK_HARDWARE_RETRY_BASE_DELAY_MS: optionalPositiveIntSchema,
  KIOSK_HARDWARE_RETRY_MAX_DELAY_MS: optionalPositiveIntSchema,
  KIOSK_ROOT: optionalString,
  KIOSK_DATA_ROOT: optionalString,
  KIOSK_PYTHON_EXE: optionalString,
  KIOSK_INSIGHTFACE_ROOT: optionalString,
  KIOSK_STRICT_ENV_VALIDATION: optionalString,
  KIOSK_LOG_LEVEL: optionalLogLevelSchema,
  LOG_LEVEL: optionalLogLevelSchema,
}).passthrough()

export interface StartupValidationResult {
  ok: boolean
  errors: string[]
  warnings: string[]
  summary: {
    nodeEnv: string
    productServiceMode: 'local' | 'api'
    p2pEnabled: boolean
    p2pExplicitlyConfigured: boolean
    cardTerminalEnabled: boolean
    receiptPrinterEnabled: boolean
  }
}

function isTruthy(value: unknown): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value !== 0
  if (typeof value !== 'string') return false
  return TRUTHY.has(value.trim().toLowerCase())
}

function isFalsy(value: unknown): boolean {
  if (typeof value === 'boolean') return !value
  if (typeof value === 'number') return value === 0
  if (typeof value !== 'string') return false
  return FALSY.has(value.trim().toLowerCase())
}

function parseFeatureFlag(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback
  if (isTruthy(value)) return true
  if (isFalsy(value)) return false
  return fallback
}

function addRequired(errors: string[], envName: string, message: string): void {
  errors.push(`${envName}: ${message}`)
}

function addConfigIssue(
  errors: string[],
  warnings: string[],
  strict: boolean,
  envName: string,
  message: string,
): void {
  if (strict) {
    addRequired(errors, envName, message)
  } else {
    warnings.push(`${envName}: ${message}`)
  }
}

function validateAdmin(
  errors: string[],
  warnings: string[],
  env: z.infer<typeof envSchema>,
  strict: boolean,
): void {
  const credentials = env.NUXT_ADMIN_CREDENTIALS?.trim() || ''
  const [username, pin, ...rest] = credentials.split(':')
  if (!credentials || !username || !pin || rest.length > 0) {
    addConfigIssue(errors, warnings, strict, 'NUXT_ADMIN_CREDENTIALS', 'set as username:pin with both values present')
  }

  const sessionSecret = env.NUXT_ADMIN_SESSION_SECRET?.trim() || ''
  if (sessionSecret.length < 16) {
    addConfigIssue(errors, warnings, strict, 'NUXT_ADMIN_SESSION_SECRET', 'must be at least 16 characters')
  }
}

function validateFeatureContracts(errors: string[], warnings: string[], env: z.infer<typeof envSchema>): void {
  if (env.NUXT_PUBLIC_PRODUCT_SERVICE_MODE === 'api' && !env.ANDINO_ACCESS_TOKEN?.trim()) {
    addRequired(errors, 'ANDINO_ACCESS_TOKEN', 'required when NUXT_PUBLIC_PRODUCT_SERVICE_MODE=api')
  }

  const explicitP2P = env.P2P_ENABLED !== undefined || env.NUXT_PUBLIC_P2P_ENABLED !== undefined
  const p2pEnabled = explicitP2P
    ? parseFeatureFlag(env.P2P_ENABLED ?? env.NUXT_PUBLIC_P2P_ENABLED, false)
    : false
  const p2pSecret = (env.P2P_SHARED_SECRET || env.NUXT_P2P_SECRET || '').trim()
  if (p2pEnabled && p2pSecret.length < 16) {
    addRequired(errors, 'P2P_SHARED_SECRET', 'must be at least 16 characters when P2P_ENABLED=true')
  }

  if (!explicitP2P && env.NODE_ENV !== 'production') {
    warnings.push('P2P_ENABLED is not set; development may default P2P on, but startup disables it when no secret is configured')
  }

  const hardware = getUnifiedHardwareConfig(env as NodeJS.ProcessEnv)
  const posEnabled = hardware.pos.enabled
  const posDriver = hardware.pos.driver
  if (posEnabled && !['mock', 'transbank-pos'].includes(posDriver)) {
    addRequired(errors, 'KIOSK_HARDWARE_POS_DRIVER', 'must be mock or transbank-pos when card terminal is enabled')
  }
  if (posEnabled && posDriver === 'transbank-pos') {
    const hasPort = Boolean(hardware.pos.port)
    const autoconnect = hardware.pos.autoconnect
    if (!hasPort && !autoconnect) {
      addRequired(errors, 'KIOSK_HARDWARE_POS_PORT', 'set a serial port or set KIOSK_HARDWARE_POS_AUTOCONNECT=true for transbank-pos')
    }
  }

  const printerEnabled = hardware.printer.enabled
  const printerDriver = hardware.printer.driver
  if (printerEnabled && !['mock', 'file', 'tcp', 'command', 'spooler'].includes(printerDriver)) {
    addRequired(errors, 'KIOSK_HARDWARE_PRINTER_DRIVER', 'must be mock, file, tcp, command, or spooler when printer is enabled')
  }
  if (printerEnabled && printerDriver === 'tcp' && !hardware.printer.host) {
    addRequired(errors, 'KIOSK_HARDWARE_PRINTER_HOST', 'required when KIOSK_HARDWARE_PRINTER_DRIVER=tcp')
  }
  if (printerEnabled && printerDriver === 'command' && !hardware.printer.command) {
    addRequired(errors, 'KIOSK_HARDWARE_PRINTER_COMMAND', 'required when KIOSK_HARDWARE_PRINTER_DRIVER=command')
  }
  if (printerEnabled && printerDriver === 'spooler') {
    if (!hardware.printer.printerName) {
      addRequired(errors, 'KIOSK_HARDWARE_PRINTER_NAME', 'required when KIOSK_HARDWARE_PRINTER_DRIVER=spooler')
    }
    if (!hardware.printer.helperPath) {
      addRequired(errors, 'KIOSK_HARDWARE_PRINTER_HELPER_PATH', 'required when KIOSK_HARDWARE_PRINTER_DRIVER=spooler')
    }
  }
}

export function validateStartupEnvironment(input: EnvMap = process.env): StartupValidationResult {
  const parsed = envSchema.safeParse(input)
  const errors: string[] = []
  const warnings: string[] = []

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors.push(`${issue.path.join('.') || 'environment'}: ${issue.message}`)
    }
  }

  const env = parsed.success ? parsed.data : envSchema.parse({})
  const strictCoreConfig = env.NODE_ENV === 'production' || parseFeatureFlag(env.KIOSK_STRICT_ENV_VALIDATION, false)
  validateAdmin(errors, warnings, env, strictCoreConfig)
  validateFeatureContracts(errors, warnings, env)

  const p2pExplicitlyConfigured = env.P2P_ENABLED !== undefined || env.NUXT_PUBLIC_P2P_ENABLED !== undefined
  const hardware = getUnifiedHardwareConfig(env as NodeJS.ProcessEnv)
  return {
    ok: errors.length === 0,
    errors,
    warnings,
    summary: {
      nodeEnv: env.NODE_ENV || 'development',
      productServiceMode: env.NUXT_PUBLIC_PRODUCT_SERVICE_MODE,
      p2pEnabled: p2pExplicitlyConfigured
        ? parseFeatureFlag(env.P2P_ENABLED ?? env.NUXT_PUBLIC_P2P_ENABLED, false)
        : false,
      p2pExplicitlyConfigured,
      cardTerminalEnabled: hardware.pos.enabled,
      receiptPrinterEnabled: hardware.printer.enabled,
    },
  }
}
