import { spawn } from 'node:child_process'
import { createConnection } from 'node:net'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { getUnifiedHardwareConfig, withRetry } from './hardwareConfig'

type ReceiptPrinterDriver = 'disabled' | 'mock' | 'file' | 'tcp' | 'command' | 'spooler'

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
  helperPath: string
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

function normalizeDriver(value: unknown): ReceiptPrinterDriver {
  const normalized = String(value || '').trim().toLowerCase()
  if (normalized === 'mock') return 'mock'
  if (normalized === 'file') return 'file'
  if (normalized === 'tcp' || normalized === 'network') return 'tcp'
  if (normalized === 'command' || normalized === 'helper') return 'command'
  if (normalized === 'spooler' || normalized === 'echoo' || normalized === 'echoo-spooler' || normalized === 'system-spooler') return 'spooler'
  return 'disabled'
}

function isPrintable(c: string): boolean {
  const code = c.charCodeAt(0)
  return (
    (code >= 0x20 && code <= 0x7e) ||
    code === 0x09 ||
    code === 0x0a ||
    code === 0x0d
  )
}

function normalizeText(value: unknown): string {
  return String(value ?? '')
    .split('')
    .filter(isPrintable)
    .join('')
    .slice(0, MAX_LINE_LENGTH)
}

function getConfig(env: NodeJS.ProcessEnv = process.env): ReceiptPrinterConfig {
  const unified = getUnifiedHardwareConfig(env)
  const driver = normalizeDriver(unified.printer.driver)

  return {
    enabled: unified.printer.enabled,
    driver: unified.printer.enabled ? driver : 'disabled',
    printerName: unified.printer.printerName,
    port: unified.printer.port,
    host: unified.printer.host,
    tcpPort: unified.printer.tcpPort,
    outputPath: unified.printer.outputPath,
    command: unified.printer.command,
    commandArgs: unified.printer.commandArgs,
    helperPath: unified.printer.helperPath,
    timeoutMs: unified.printer.timeoutMs,
  }
}

function getTarget(config: ReceiptPrinterConfig): string | undefined {
  if (config.driver === 'mock') return 'mock'
  if (config.driver === 'file') return config.outputPath || resolveWritableKioskPath('data', 'receipt-printer', 'last-receipt.bin')
  if (config.driver === 'tcp' && config.host) return `${config.host}:${config.tcpPort}`
  if (config.driver === 'command' && config.command) return [config.command, ...config.commandArgs].join(' ')
  if (config.driver === 'spooler' && config.printerName && config.helperPath) return `${config.printerName} via ${config.helperPath}`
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

async function writeTcp(config: ReceiptPrinterConfig, payload: Uint8Array, env: NodeJS.ProcessEnv): Promise<void> {
  await withRetry(async () => {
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
  }, getUnifiedHardwareConfig(env).retry, 'Printer TCP write')
}

async function writeCommand(config: ReceiptPrinterConfig, payload: Uint8Array, env: NodeJS.ProcessEnv): Promise<void> {
  await withRetry(async () => {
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
        if (code === 0) { resolve() } else { reject(new Error(stderr.trim() || `Receipt printer command exited with code ${code}`)) }
      })
      child.stdin?.end(payload)
    })
  }, getUnifiedHardwareConfig(env).retry, 'Printer command write')
}

async function writeSpooler(config: ReceiptPrinterConfig, payload: Uint8Array, env: NodeJS.ProcessEnv): Promise<void> {
  await withRetry(async () => {
    await new Promise<void>((resolve, reject) => {
      const args = [
        'print-raw',
        '--printer',
        config.printerName,
        '--job-name',
        'Self-service cafeteria receipt',
        '--json',
      ]
      const child = spawn(config.helperPath, args, {
        shell: false,
        windowsHide: true,
        stdio: ['pipe', 'pipe', 'pipe'],
      })
      let stdout = ''
      let stderr = ''
      const timer = setTimeout(() => {
        child.kill()
        reject(new Error('Receipt printer spooler timed out'))
      }, config.timeoutMs)

      child.stdout?.setEncoding('utf8')
      child.stderr?.setEncoding('utf8')
      child.stdout?.on('data', chunk => { stdout += String(chunk) })
      child.stderr?.on('data', chunk => { stderr += String(chunk) })
      child.on('error', error => {
        clearTimeout(timer)
        reject(error)
      })
      child.on('exit', code => {
        clearTimeout(timer)
        if (code !== 0) {
          reject(new Error(stderr.trim() || `Receipt printer spooler exited with code ${code}`))
          return
        }
        try {
          const parsed = JSON.parse(stdout || '{}') as { success?: boolean; error?: { message?: string; code?: string } }
          if (parsed.success === false) {
            reject(new Error(parsed.error?.message || parsed.error?.code || 'Receipt printer spooler failed'))
            return
          }
          resolve()
        } catch {
          reject(new Error('Receipt printer spooler returned invalid JSON'))
        }
      })
      child.stdin?.end(payload)
    })
  }, getUnifiedHardwareConfig(env).retry, 'Printer spooler write')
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
    await writeTcp(config, payload, env)
  } else if (config.driver === 'command') {
    await writeCommand(config, payload, env)
  } else if (config.driver === 'spooler') {
    await writeSpooler(config, payload, env)
  }

  return {
    ok: true,
    driver: config.driver,
    target: status.target,
    bytes: payload.byteLength,
  }
}
