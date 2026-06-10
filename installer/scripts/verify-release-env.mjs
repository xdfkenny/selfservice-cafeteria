#!/usr/bin/env node
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

const signingValues = [
  'CSC_LINK',
  'WIN_CSC_LINK',
].filter(name => Boolean(process.env[name]?.trim()))

const missing = []
const channel = process.env.ELECTRON_BUILDER_CHANNEL?.trim()
const repoRoot = resolve(import.meta.dirname, '..', '..')

function featureFlagEnabled(value, fallback) {
  if (value === undefined) return fallback
  const normalized = String(value).trim().toLowerCase()
  if (['1', 'true', 'yes', 'on'].includes(normalized)) return true
  if (['0', 'false', 'no', 'off', ''].includes(normalized)) return false
  return fallback
}

function requirePath(relativePath) {
  if (!existsSync(join(repoRoot, relativePath))) {
    missing.push(relativePath)
  }
}

if (!channel) {
  missing.push('ELECTRON_BUILDER_CHANNEL')
}

if (!process.env.GH_TOKEN?.trim() && !process.env.GITHUB_TOKEN?.trim()) {
  missing.push('GH_TOKEN or GITHUB_TOKEN')
}

if (signingValues.length === 0) {
  missing.push('one Windows signing identity: CSC_LINK or WIN_CSC_LINK')
}

if ((process.env.CSC_LINK || process.env.WIN_CSC_LINK) && !process.env.CSC_KEY_PASSWORD?.trim() && !process.env.WIN_CSC_KEY_PASSWORD?.trim()) {
  missing.push('CSC_KEY_PASSWORD or WIN_CSC_KEY_PASSWORD')
}

if (featureFlagEnabled(process.env.KIOSK_FACE_CAMERA_ENABLED, true)) {
  requirePath('frontend/runtimes/python/base')
  requirePath('frontend/models/insightface/models/buffalo_l/det_10g.onnx')
  requirePath('frontend/models/insightface/models/buffalo_l/w600k_r50.onnx')
}

if (missing.length > 0) {
  console.error('Release publish preflight failed. Missing:')
  for (const item of missing) {
    console.error(`- ${item}`)
  }
  process.exit(1)
}

console.log(`Release publish preflight passed for channel "${channel}".`)
