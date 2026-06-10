#!/usr/bin/env node
// Phase 1 - Production server startup script
// Single source of truth for production mode. No Windows/Unix duplication.

import { existsSync, readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const scriptDir = dirname(fileURLToPath(import.meta.url))
const projectRoot = resolve(scriptDir, '..')
const dataRoot = process.env.KIOSK_DATA_ROOT || projectRoot
const bundledModelRoot = resolve(projectRoot, 'models', 'insightface')
const requiredModelFiles = ['det_10g.onnx', 'w600k_r50.onnx']
const bundledPython = resolve(
  projectRoot,
  'server',
  'python',
  '.venv',
  process.platform === 'win32' ? 'Scripts' : 'bin',
  process.platform === 'win32' ? 'python.exe' : 'python',
)

function loadEnvFile(envPath) {
  if (!existsSync(envPath)) return
  const content = readFileSync(envPath, 'utf-8')
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIdx = trimmed.indexOf('=')
    if (eqIdx === -1) continue
    const key = trimmed.slice(0, eqIdx).trim()
    let val = trimmed.slice(eqIdx + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (key && !process.env[key]) {
      process.env[key] = val
    }
  }
}

for (const envPath of [
  resolve(dataRoot, 'config', '.env.local'),
  resolve(dataRoot, 'config', '.env'),
  resolve(dataRoot, '.env.local'),
  resolve(dataRoot, '.env'),
  resolve(projectRoot, '.env.local'),
  resolve(projectRoot, '.env'),
  resolve(projectRoot, 'config', '.env.local'),
  resolve(projectRoot, 'config', '.env'),
]) {
  loadEnvFile(envPath)
}

process.env.NODE_ENV = 'production'
process.env.NITRO_HOST = process.env.NITRO_HOST || process.env.HOST || '0.0.0.0'
process.env.HOST = process.env.NITRO_HOST
process.env.NITRO_PORT = process.env.NITRO_PORT || process.env.PORT || '3000'
process.env.PORT = process.env.NITRO_PORT
const defaultP2PEnabled = process.env.NODE_ENV === 'production' ? 'false' : 'true'
process.env.P2P_PORT = process.env.P2P_PORT || '3001'
process.env.P2P_ENABLED = process.env.P2P_ENABLED || defaultP2PEnabled
process.env.NUXT_PUBLIC_P2P_ENABLED = process.env.NUXT_PUBLIC_P2P_ENABLED || process.env.P2P_ENABLED
process.env.NUXT_PUBLIC_P2P_PORT = process.env.NUXT_PUBLIC_P2P_PORT || process.env.P2P_PORT
if (process.env.P2P_SHARED_SECRET && !process.env.NUXT_P2P_SECRET) {
  process.env.NUXT_P2P_SECRET = process.env.P2P_SHARED_SECRET
}
process.env.KIOSK_ROOT = projectRoot
process.env.KIOSK_DATA_ROOT = dataRoot

if (!process.env.KIOSK_PYTHON_EXE && existsSync(bundledPython)) {
  process.env.KIOSK_PYTHON_EXE = bundledPython
}

if (!process.env.KIOSK_INSIGHTFACE_ROOT && existsSync(bundledModelRoot)) {
  process.env.KIOSK_INSIGHTFACE_ROOT = bundledModelRoot
}
if (!process.env.KIOSK_INSIGHTFACE_ROOT && process.env.KIOSK_FACE_REQUIRE_PREWARMED_MODEL === 'true') {
  process.env.KIOSK_INSIGHTFACE_ROOT = bundledModelRoot
}

if (process.env.KIOSK_FACE_REQUIRE_PREWARMED_MODEL === 'true') {
  const activeModelRoot = process.env.KIOSK_INSIGHTFACE_ROOT || bundledModelRoot
  const activeModelDir = resolve(activeModelRoot, 'models', 'buffalo_l')
  const missingModelFiles = requiredModelFiles.filter((file) => !existsSync(resolve(activeModelDir, file)))
  if (missingModelFiles.length > 0) {
    console.warn(`[start-production] InsightFace buffalo_l model is not prewarmed at ${activeModelDir}. Missing: ${missingModelFiles.join(', ')}`)
    console.warn('[start-production] Run the kiosk launcher with network access so first-run install can prepare the face model.')
  }
}

process.chdir(projectRoot)

const serverEntryCandidates = [
  resolve(projectRoot, '.output', 'server', 'index.mjs'),
  resolve(projectRoot, 'server', '.output', 'server', 'index.mjs'),
]
const serverEntry = serverEntryCandidates.find((candidate) => existsSync(candidate))

if (!serverEntry) {
  console.error(`[start-production] Missing production server entry in: ${serverEntryCandidates.join(', ')}`)
  console.error('[start-production] Run `pnpm build` from the frontend directory first.')
  process.exit(1)
}

console.log(`[start-production] Project root: ${projectRoot}`)
console.log(`[start-production] Data root: ${process.env.KIOSK_DATA_ROOT}`)
console.log(`[start-production] Server: ${serverEntry}`)
console.log(`[start-production] Listening on ${process.env.HOST}:${process.env.PORT}`)
console.log(`[start-production] P2P enabled: ${process.env.P2P_ENABLED} on port ${process.env.P2P_PORT}`)
console.log(`[start-production] Python: ${process.env.KIOSK_PYTHON_EXE || 'system default'}`)
console.log(`[start-production] InsightFace root: ${process.env.KIOSK_INSIGHTFACE_ROOT || 'default user cache'}`)

await import(pathToFileURL(serverEntry).href)
