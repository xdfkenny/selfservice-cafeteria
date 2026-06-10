import assert from 'node:assert/strict'
import { mkdtemp, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import test from 'node:test'
import './helpers/registerSharedAlias.mjs'

const {
  encodeEscPosReceipt,
  getReceiptPrinterStatus,
  printReceipt,
} = await import('../server/utils/receiptPrinter.ts?receiptPrinterTests')

test('receipt printer status stays disabled by default', () => {
  const status = getReceiptPrinterStatus({})
  assert.equal(status.available, false)
  assert.equal(status.driver, 'disabled')
})

test('receipt printer encodes ESC/POS without unsafe control text', () => {
  const bytes = encodeEscPosReceipt({
    title: 'Cafe',
    lines: [{ text: 'Hello\u0000 world', bold: true }],
  })

  const text = new TextDecoder().decode(bytes)
  assert.match(text, /Cafe/)
  assert.match(text, /Hello world/)
  assert.equal(bytes.at(0), 0x1b)
  assert.equal(bytes.at(-3), 0x1d)
})

test('receipt printer file driver writes printable command bytes', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'kiosk-receipt-'))
  const outputPath = join(dir, 'receipt.bin')

  const result = await printReceipt({
    title: 'Printer Test',
    lines: [{ text: 'Line item' }],
  }, {
    KIOSK_RECEIPT_PRINTER_ENABLED: 'true',
    KIOSK_RECEIPT_PRINTER_DRIVER: 'file',
    KIOSK_RECEIPT_PRINTER_OUTPUT_PATH: outputPath,
  })

  const written = await readFile(outputPath)
  assert.equal(result.ok, true)
  assert.equal(result.driver, 'file')
  assert.equal(result.bytes, written.byteLength)
  assert.match(new TextDecoder().decode(written), /Line item/)
})

test('receipt printer accepts unified file driver aliases', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'kiosk-receipt-'))
  const outputPath = join(dir, 'receipt.bin')

  const result = await printReceipt({
    title: 'Printer Test',
    lines: [{ text: 'Unified alias line' }],
  }, {
    KIOSK_HARDWARE_PRINTER_ENABLED: 'true',
    KIOSK_HARDWARE_PRINTER_DRIVER: 'file',
    KIOSK_HARDWARE_PRINTER_OUTPUT_PATH: outputPath,
  })

  const written = await readFile(outputPath)
  assert.equal(result.ok, true)
  assert.equal(result.driver, 'file')
  assert.match(new TextDecoder().decode(written), /Unified alias line/)
})

test('receipt printer exposes Echoo-compatible spooler target', () => {
  const status = getReceiptPrinterStatus({
    KIOSK_HARDWARE_PRINTER_ENABLED: 'true',
    KIOSK_HARDWARE_PRINTER_DRIVER: 'echoo',
    KIOSK_HARDWARE_PRINTER_NAME: 'Generic / Text Only',
    KIOSK_HARDWARE_PRINTER_HELPER_PATH: 'C:\\tools\\escpos-spooler.exe',
  })

  assert.equal(status.available, true)
  assert.equal(status.driver, 'spooler')
  assert.match(status.target || '', /Generic \/ Text Only/)
  assert.match(status.target || '', /escpos-spooler\.exe/)
})
