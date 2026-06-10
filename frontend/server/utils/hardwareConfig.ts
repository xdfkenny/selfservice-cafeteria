type HardwareDriver = 'disabled' | 'mock' | 'transbank-pos' | 'file' | 'tcp' | 'command' | 'spooler'
type TerminalMode = 'integrado' | 'autoservicio'

export interface UnifiedHardwareConfig {
  pos: {
    enabled: boolean
    driver: HardwareDriver
    mode: TerminalMode
    port: string
    baudRate: number | undefined
    autoconnect: boolean
    timeoutMs: number
    amountMultiplier: number
    loadKeysOnConnect: boolean
    mockApprove: boolean
    mockApprovalCode: string
  }
  printer: {
    enabled: boolean
    driver: HardwareDriver
    printerName: string
    port: string
    host: string
    tcpPort: number
    outputPath: string
    command: string
    commandArgs: string[]
    helperPath: string
    timeoutMs: number
  }
  retry: {
    maxAttempts: number
    baseDelayMs: number
    maxDelayMs: number
  }
}

function isTruthy(value: unknown): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value !== 0
  if (typeof value === 'string') return ['1', 'true', 'yes', 'on'].includes(value.trim().toLowerCase())
  return false
}

function firstDefined(...values: unknown[]): unknown {
  for (let index = 0; index < values.length; index++) {
    const value = values[index]
    const isFallback = index === values.length - 1
    if (value !== undefined && value !== null && (isFallback || String(value).trim() !== '')) {
      return value
    }
  }
  return undefined
}

function positiveInteger(value: unknown, fallback: number): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback
}

function optionalPositiveInteger(value: unknown): number | undefined {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : undefined
}

function normalizeDriver(value: unknown): HardwareDriver {
  const s = String(value || '').trim().toLowerCase()
  if (s === 'mock') return 'mock'
  if (s === 'transbank' || s === 'transbank-pos' || s === 'verifone') return 'transbank-pos'
  if (s === 'file') return 'file'
  if (s === 'tcp' || s === 'network') return 'tcp'
  if (s === 'command' || s === 'helper') return 'command'
  if (s === 'spooler' || s === 'echoo' || s === 'echoo-spooler' || s === 'system-spooler') return 'spooler'
  return 'disabled'
}

export function getUnifiedHardwareConfig(env: NodeJS.ProcessEnv = process.env): UnifiedHardwareConfig {
  const posEnabled = isTruthy(firstDefined(env.KIOSK_HARDWARE_POS_ENABLED, env.VERIFONE_POS_ENABLED))
  const printerEnabled = isTruthy(firstDefined(env.KIOSK_HARDWARE_PRINTER_ENABLED, env.KIOSK_RECEIPT_PRINTER_ENABLED))

  const posDriverRaw = firstDefined(env.KIOSK_HARDWARE_POS_DRIVER, env.VERIFONE_POS_DRIVER)
  const printerDriverRaw = firstDefined(env.KIOSK_HARDWARE_PRINTER_DRIVER, env.KIOSK_RECEIPT_PRINTER_DRIVER)

  return {
    pos: {
      enabled: posEnabled,
      driver: posEnabled ? normalizeDriver(posDriverRaw) : 'disabled',
      mode: String(firstDefined(env.KIOSK_HARDWARE_POS_MODE, env.VERIFONE_POS_MODE, 'integrado')).trim().toLowerCase() === 'autoservicio' ? 'autoservicio' : 'integrado',
      port: String(firstDefined(env.KIOSK_HARDWARE_POS_PORT, env.VERIFONE_POS_PORT, '')).trim(),
      baudRate: optionalPositiveInteger(firstDefined(env.KIOSK_HARDWARE_POS_BAUD_RATE, env.VERIFONE_POS_BAUD_RATE)),
      autoconnect: isTruthy(firstDefined(env.KIOSK_HARDWARE_POS_AUTOCONNECT, env.VERIFONE_POS_AUTOCONNECT)),
      timeoutMs: positiveInteger(firstDefined(env.KIOSK_HARDWARE_POS_TIMEOUT_MS, env.VERIFONE_POS_TIMEOUT_MS), 45_000),
      amountMultiplier: positiveInteger(firstDefined(env.KIOSK_HARDWARE_POS_AMOUNT_MULTIPLIER, env.VERIFONE_POS_AMOUNT_MULTIPLIER), 100),
      loadKeysOnConnect: isTruthy(firstDefined(env.KIOSK_HARDWARE_POS_LOAD_KEYS_ON_CONNECT, env.VERIFONE_POS_LOAD_KEYS_ON_CONNECT)),
      mockApprove: !['0', 'false', 'no'].includes(String(firstDefined(env.KIOSK_HARDWARE_POS_MOCK_APPROVE, env.VERIFONE_POS_MOCK_APPROVE, 'true')).trim().toLowerCase()),
      mockApprovalCode: String(firstDefined(env.KIOSK_HARDWARE_POS_MOCK_APPROVAL_CODE, env.VERIFONE_POS_MOCK_APPROVAL_CODE, 'MOCK00')).trim(),
    },
    printer: {
      enabled: printerEnabled,
      driver: printerEnabled ? normalizeDriver(printerDriverRaw) : 'disabled',
      printerName: String(firstDefined(env.KIOSK_HARDWARE_PRINTER_NAME, env.KIOSK_RECEIPT_PRINTER_NAME, '')).trim(),
      port: String(firstDefined(env.KIOSK_HARDWARE_PRINTER_PORT, env.KIOSK_RECEIPT_PRINTER_PORT, '')).trim(),
      host: String(firstDefined(env.KIOSK_HARDWARE_PRINTER_HOST, env.KIOSK_RECEIPT_PRINTER_HOST, '')).trim(),
      tcpPort: positiveInteger(firstDefined(env.KIOSK_HARDWARE_PRINTER_TCP_PORT, env.KIOSK_RECEIPT_PRINTER_TCP_PORT), 9100),
      outputPath: String(firstDefined(env.KIOSK_HARDWARE_PRINTER_OUTPUT_PATH, env.KIOSK_RECEIPT_PRINTER_OUTPUT_PATH, '')).trim(),
      command: String(firstDefined(env.KIOSK_HARDWARE_PRINTER_COMMAND, env.KIOSK_RECEIPT_PRINTER_COMMAND, '')).trim(),
      commandArgs: parseCommandArgs(firstDefined(env.KIOSK_HARDWARE_PRINTER_COMMAND_ARGS, env.KIOSK_RECEIPT_PRINTER_COMMAND_ARGS)),
      helperPath: String(
        firstDefined(
          env.KIOSK_HARDWARE_PRINTER_HELPER_PATH,
          env.KIOSK_RECEIPT_PRINTER_HELPER_PATH,
          env.ESCPOS_SPOOLER_HELPER_PATH,
          env.ESC_POS_SPOOLER_HELPER_PATH,
          '',
        ),
      ).trim(),
      timeoutMs: positiveInteger(firstDefined(env.KIOSK_HARDWARE_PRINTER_TIMEOUT_MS, env.KIOSK_RECEIPT_PRINTER_TIMEOUT_MS), 15_000),
    },
    retry: {
      maxAttempts: positiveInteger(env.KIOSK_HARDWARE_RETRY_MAX_ATTEMPTS, 3),
      baseDelayMs: positiveInteger(env.KIOSK_HARDWARE_RETRY_BASE_DELAY_MS, 500),
      maxDelayMs: positiveInteger(env.KIOSK_HARDWARE_RETRY_MAX_DELAY_MS, 10_000),
    },
  }
}

function parseCommandArgs(value: unknown): string[] {
  if (!value) return []
  try {
    const parsed = JSON.parse(String(value))
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  config: UnifiedHardwareConfig['retry'] = { maxAttempts: 3, baseDelayMs: 500, maxDelayMs: 10000 },
  context = 'hardware',
  shouldRetry: (err: Error, attempt: number) => boolean = () => true,
): Promise<T> {
  let lastError: Error | null = null
  for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
    try {
      return await fn()
    } catch (err: unknown) {
      lastError = err instanceof Error ? err : new Error(String(err))
      if (attempt < config.maxAttempts && shouldRetry(lastError, attempt)) {
        const delay = Math.min(config.baseDelayMs * Math.pow(2, attempt - 1), config.maxDelayMs)
        console.warn(`[${context}] Attempt ${attempt}/${config.maxAttempts} failed, retrying in ${delay}ms`)
        await new Promise(resolve => setTimeout(resolve, delay))
      } else {
        break
      }
    }
  }
  throw lastError || new Error(`${context} operation failed after ${config.maxAttempts} attempts`)
}
