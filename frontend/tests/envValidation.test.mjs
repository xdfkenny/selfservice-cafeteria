import assert from 'node:assert/strict'
import test from 'node:test'
import './helpers/registerSharedAlias.mjs'

const {
  validateStartupEnvironment,
} = await import('../server/utils/envValidation.ts?envValidationTests')

test('startup env validation accepts the local kiosk baseline', () => {
  const result = validateStartupEnvironment({
    NODE_ENV: 'development',
    NUXT_ADMIN_CREDENTIALS: 'admin:1234',
    NUXT_ADMIN_SESSION_SECRET: '1234567890abcdef',
    NUXT_PUBLIC_PRODUCT_SERVICE_MODE: 'local',
    P2P_ENABLED: 'false',
    NITRO_PORT: '3000',
  })

  assert.equal(result.ok, true)
  assert.deepEqual(result.errors, [])
  assert.equal(result.summary.productServiceMode, 'local')
  assert.equal(result.summary.p2pEnabled, false)
})

test('startup env validation fails API mode without an Andino token', () => {
  const result = validateStartupEnvironment({
    NODE_ENV: 'production',
    NUXT_ADMIN_CREDENTIALS: 'admin:1234',
    NUXT_ADMIN_SESSION_SECRET: '1234567890abcdef',
    NUXT_PUBLIC_PRODUCT_SERVICE_MODE: 'api',
    P2P_ENABLED: 'false',
  })

  assert.equal(result.ok, false)
  assert.match(result.errors.join('\n'), /ANDINO_ACCESS_TOKEN/)
})

test('startup env validation fails explicit P2P without a strong secret', () => {
  const result = validateStartupEnvironment({
    NODE_ENV: 'production',
    NUXT_ADMIN_CREDENTIALS: 'admin:1234',
    NUXT_ADMIN_SESSION_SECRET: '1234567890abcdef',
    NUXT_PUBLIC_PRODUCT_SERVICE_MODE: 'local',
    P2P_ENABLED: 'true',
    P2P_SHARED_SECRET: 'short',
  })

  assert.equal(result.ok, false)
  assert.match(result.errors.join('\n'), /P2P_SHARED_SECRET/)
})

test('startup env validation accepts unified hardware aliases', () => {
  const result = validateStartupEnvironment({
    NODE_ENV: 'production',
    NUXT_ADMIN_CREDENTIALS: 'admin:1234',
    NUXT_ADMIN_SESSION_SECRET: '1234567890abcdef',
    NUXT_PUBLIC_PRODUCT_SERVICE_MODE: 'local',
    P2P_ENABLED: 'false',
    KIOSK_HARDWARE_POS_ENABLED: 'true',
    KIOSK_HARDWARE_POS_DRIVER: 'mock',
    KIOSK_HARDWARE_PRINTER_ENABLED: 'true',
    KIOSK_HARDWARE_PRINTER_DRIVER: 'spooler',
    KIOSK_HARDWARE_PRINTER_NAME: 'Generic / Text Only',
    KIOSK_HARDWARE_PRINTER_HELPER_PATH: 'C:\\tools\\escpos-spooler.exe',
  })

  assert.equal(result.ok, true)
  assert.deepEqual(result.errors, [])
  assert.equal(result.summary.cardTerminalEnabled, true)
  assert.equal(result.summary.receiptPrinterEnabled, true)
})

test('startup env validation rejects incomplete unified spooler printer config', () => {
  const result = validateStartupEnvironment({
    NODE_ENV: 'production',
    NUXT_ADMIN_CREDENTIALS: 'admin:1234',
    NUXT_ADMIN_SESSION_SECRET: '1234567890abcdef',
    NUXT_PUBLIC_PRODUCT_SERVICE_MODE: 'local',
    P2P_ENABLED: 'false',
    KIOSK_HARDWARE_PRINTER_ENABLED: 'true',
    KIOSK_HARDWARE_PRINTER_DRIVER: 'spooler',
  })

  assert.equal(result.ok, false)
  assert.match(result.errors.join('\n'), /KIOSK_HARDWARE_PRINTER_NAME/)
  assert.match(result.errors.join('\n'), /KIOSK_HARDWARE_PRINTER_HELPER_PATH/)
})
