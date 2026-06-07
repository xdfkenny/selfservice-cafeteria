import { spawn } from 'node:child_process'
import { createConnection } from 'node:net'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

type ReceiptPrinterDriver = 'disabled' | 'mock' | 'file' | 'tcp' | 'command'

interface ReceiptPrinterConfig {
  enabled: boolean
  driver: ReceiptPrinterDriver
  printerName: string
  port: string
  host: string
  tcpPort: number
  outputPath: string
  command: string
  commandArgs: string[]
  timeoutMs: number
}

export interface ReceiptPrinterStatus {
  available: boolean
  enabled: boolean
  driver: ReceiptPrinterDriver
  target?: string
  message: string
}

export interface ReceiptLine {
  text: string
  align?: 'left' | 'center' | 'right'
  bold?: boolean
  doubleWidth?: boolean
  doubleHeight?: boolean
}

export interface ReceiptPrintRequest {
  title?: string
  lines: ReceiptLine[]
  cut?: boolean
  openDrawer?: boolean
}

const ESC = 0x1b
const GS = 0x1d
const LF = 0x0a
const MAX_LINE_LENGTH = 96

function resolveWritableKioskPath(...segments: string[]): string {
  return join(
    process.env.KIOSK_DATA_ROOT?.trim() || process.env.KIOSK_ROOT?.trim() || process.cwd(),
    ...segments,
  )
}

function isTruthy(value: unknown): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value !== 0
  return ['1', 'true', 'yes', 'on'].includes(String(value || '').trim().toLowerCase())
}

function positiveInteger(value: unknown, fallback: number): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback
}

function normalizeDriver(value: unknown): ReceiptPrinterDriver {
  const normalized = String(value || '').trim().toLowerCase()
  if (normalized === 'mock') return 'mock'
  if (normalized === 'file') return 'file'
  if (normalized === 'tcp' || normalized === 'network') return 'tcp'
  if (normalized === 'command' || normalized === 'helper') return 'command'
  return 'disabled'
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

function normalizeText(value: unknown): string {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '')
    .slice(0, MAX_LINE_LENGTH)
}

function getConfig(env: NodeJS.ProcessEnv = process.env): ReceiptPrinterConfig {
  const enabled = isTruthy(env.KIOSK_RECEIPT_PRINTER_ENABLED)
  const driver = normalizeDriver(env.KIOSK_RECEIPT_PRINTER_DRIVER)

  return {
    enabled,
    driver: enabled ? driver : 'disabled',
    printerName: String(env.KIOSK_RECEIPT_PRINTER_NAME || '').trim(),
    port: String(env.KIOSK_RECEIPT_PRINTER_PORT || '').trim(),
    host: String(env.KIOSK_RECEIPT_PRINTER_HOST || '').trim(),
    tcpPort: positiveInteger(env.KIOSK_RECEIPT_PRINTER_TCP_PORT, 9100),
    outputPath: String(env.KIOSK_RECEIPT_PRINTER_OUTPUT_PATH || '').trim(),
    command: String(env.KIOSK_RECEIPT_PRINTER_COMMAND || '').trim(),
    commandArgs: parseCommandArgs(env.KIOSK_RECEIPT_PRINTER_COMMAND_ARGS),
    timeoutMs: positiveInteger(env.KIOSK_RECEIPT_PRINTER_TIMEOUT_MS, 15_000),
  }
}

function getTarget(config: ReceiptPrinterConfig): string | undefined {
  if (config.driver === 'mock') return 'mock'
  if (config.driver === 'file') return config.outputPath || resolveWritableKioskPath('data', 'receipt-printer', 'last-receipt.bin')
  if (config.driver === 'tcp' && config.host) return `${config.host}:${config.tcpPort}`
  if (config.driver === 'command' && config.command) return [config.command, ...config.commandArgs].join(' ')
  return config.printerName || config.port || undefined
}

export function getReceiptPrinterStatus(env: NodeJS.ProcessEnv = process.env): ReceiptPrinterStatus {
  const config = getConfig(env)
  const target = getTarget(config)
  const available = config.enabled
    && config.driver !== 'disabled'
    && (config.driver === 'mock' || Boolean(target))

  return {
    available,
    enabled: config.enabled,
    driver: config.driver,
    target,
    message: !config.enabled
      ? 'Receipt printer is disabled'
      : available
        ? 'Receipt printer is configured'
        : 'Receipt printer is missing a driver target',
  }
}

function pushText(bytes: number[], text: string): void {
  bytes.push(...new TextEncoder().encode(text))
}

function pushLine(bytes: number[], line: ReceiptLine): void {
  const align = line.align === 'center' ? 1 : line.align === 'right' ? 2 : 0
  const size = (line.doubleHeight ? 0x01 : 0x00) | (line.doubleWidth ? 0x10 : 0x00)
  bytes.push(ESC, 0x61, align)
  bytes.push(ESC, 0x45, line.bold ? 1 : 0)
  bytes.push(GS, 0x21, size)
  pushText(bytes, normalizeText(line.text))
  bytes.push(LF)
  bytes.push(ESC, 0x45, 0)
  bytes.push(GS, 0x21, 0)
}

export function encodeEscPosReceipt(request: ReceiptPrintRequest): Uint8Array {
  const bytes: number[] = [ESC, 0x40]

  if (request.title) {
    pushLine(bytes, {
      text: request.title,
      align: 'center',
      bold: true,
      doubleWidth: true,
    })
    bytes.push(LF)
  }

  for (const line of request.lines) {
    pushLine(bytes, line)
  }

  bytes.push(LF, LF)
  if (request.openDrawer) {
    bytes.push(ESC, 0x70, 0x00, 0x32, 0x32)
  }
  if (request.cut !== false) {
    bytes.push(GS, 0x56, 0x00)
  }

  return Uint8Array.from(bytes)
}

async function writeTcp(config: ReceiptPrinterConfig, payload: Uint8Array): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const socket = createConnection({ host: config.host, port: config.tcpPort })
    const timer = setTimeout(() => {
      socket.destroy(new Error('Receipt printer TCP connection timed out'))
    }, config.timeoutMs)

    socket.on('connect', () => socket.end(payload))
    socket.on('error', reject)
    socket.on('close', hadError => {
      clearTimeout(timer)
      if (!hadError) resolve()
    })
  })
}

async function writeCommand(config: ReceiptPrinterConfig, payload: Uint8Array): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(config.command, config.commandArgs, {
      shell: false,
      windowsHide: true,
      stdio: ['pipe', 'ignore', 'pipe'],
    })
    let stderr = ''
    const timer = setTimeout(() => {
      child.kill()
      reject(new Error('Receipt printer command timed out'))
    }, config.timeoutMs)

    child.stderr?.setEncoding('utf8')
    child.stderr?.on('data', chunk => { stderr += String(chunk) })
    child.on('error', error => {
      clearTimeout(timer)
      reject(error)
    })
    child.on('exit', code => {
      clearTimeout(timer)
      code === 0 ? resolve() : reject(new Error(stderr.trim() || `Receipt printer command exited with code ${code}`))
    })
    child.stdin?.end(payload)
  })
}

export async function printReceipt(
  request: ReceiptPrintRequest,
  env: NodeJS.ProcessEnv = process.env,
): Promise<{ ok: true; driver: ReceiptPrinterDriver; target?: string; bytes: number }> {
  const config = getConfig(env)
  const status = getReceiptPrinterStatus(env)
  if (!status.available) {
    throw createError({
      statusCode: 503,
      statusMessage: status.message,
      data: { code: 'RECEIPT_PRINTER_UNAVAILABLE' },
    })
  }

  const payload = encodeEscPosReceipt(request)
  if (config.driver === 'file') {
    const outputPath = status.target || resolveWritableKioskPath('data', 'receipt-printer', 'last-receipt.bin')
    await mkdir(dirname(outputPath), { recursive: true })
    await writeFile(outputPath, payload)
  } else if (config.driver === 'tcp') {
    await writeTcp(config, payload)
  } else if (config.driver === 'command') {
    await writeCommand(config, payload)
  }

  return {
    ok: true,
    driver: config.driver,
    target: status.target,
    bytes: payload.byteLength,
  }
}
