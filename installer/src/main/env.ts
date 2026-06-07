import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { randomBytes } from 'node:crypto'

export type EnvMap = Record<string, string>

const ENV_FILES = ['.env.local', '.env', 'config/.env.local', 'config/.env']
const WRITABLE_ENV_FILES = ['config/.env.local', 'config/.env', '.env.local', '.env']

function parseEnv(content: string): EnvMap {
  const result: EnvMap = {}
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIndex = trimmed.indexOf('=')
    if (eqIndex < 1) continue
    const key = trimmed.slice(0, eqIndex).trim()
    let value = trimmed.slice(eqIndex + 1).trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    result[key] = value
  }
  return result
}

function serializeEnv(env: EnvMap): string {
  return `${Object.entries(env)
    .map(([key, value]) => `${key}=${JSON.stringify(value)}`)
    .join('\n')}\n`
}

function readEnvFiles(root: string, names: string[]): EnvMap {
  const result: EnvMap = {}
  for (const name of names) {
    const filePath = join(root, name)
    if (!existsSync(filePath)) continue
    Object.assign(result, parseEnv(readFileSync(filePath, 'utf8')))
  }
  return result
}

export function readKioskEnv(appRoot: string, dataRoot?: string): EnvMap {
  return {
    ...readEnvFiles(appRoot, ENV_FILES),
    ...(dataRoot ? readEnvFiles(dataRoot, WRITABLE_ENV_FILES) : {}),
  }
}

export function ensureWritableEnv(_appRoot: string, dataRoot: string): string {
  const configDir = join(dataRoot, 'config')
  mkdirSync(configDir, { recursive: true })
  mkdirSync(dataRoot, { recursive: true })

  const envPath = join(configDir, '.env.local')
  const existing = existsSync(envPath) ? parseEnv(readFileSync(envPath, 'utf8')) : {}
  const next: EnvMap = {
    NUXT_PUBLIC_PRODUCT_SERVICE_MODE: 'local',
    NUXT_ADMIN_CREDENTIALS: 'admin:1234',
    NUXT_ADMIN_SESSION_SECRET: randomBytes(24).toString('hex'),
    P2P_ENABLED: 'false',
    VERIFONE_POS_ENABLED: 'false',
    VERIFONE_POS_DRIVER: 'disabled',
    VERIFONE_POS_MODE: 'integrado',
    VERIFONE_POS_AUTOCONNECT: 'true',
    VERIFONE_POS_AMOUNT_MULTIPLIER: '100',
    KIOSK_RECEIPT_PRINTER_ENABLED: 'false',
    KIOSK_QR_SCANNER_ENABLED: 'false',
    KIOSK_FACE_CAMERA_ENABLED: 'true',
    ...existing,
  }

  mkdirSync(dirname(envPath), { recursive: true })
  writeFileSync(envPath, serializeEnv(next), 'utf8')
  return envPath
}
