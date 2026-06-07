import assert from 'node:assert/strict'
import test from 'node:test'
import { createMockEvent, installH3Mocks } from './helpers/h3Mocks.mjs'

installH3Mocks()

const {
  assertNoSensitiveCardData,
  buildTerminalTicket,
  runPaymentTerminalSale,
  sanitizeTerminalSaleResponse,
  toTerminalAmount,
} = await import('../server/utils/paymentTerminal.ts?paymentTerminalTests')

test('payment terminal rejects raw card data before processing', () => {
  assert.throws(
    () => assertNoSensitiveCardData({ cart: { items: [] }, cardNumber: '4111111111111111' }),
    (error) => error.statusCode === 400 && error.data?.code === 'RAW_CARD_DATA_REJECTED',
  )
})

test('terminal response sanitization stores only safe payment metadata', () => {
  const reference = sanitizeTerminalSaleResponse({
    successful: true,
    responseCode: 0,
    responseMessage: 'Aprobado',
    accountNumber: '4111111111111111',
    voucher: 'full voucher text',
    last4Digits: '1111',
    operationNumber: '123456',
    authorizationCode: 'ABC123',
    ticket: '654321',
  }, 'test-provider')

  assert.equal(reference.status, 'approved')
  assert.equal(reference.last4, '1111')
  assert.equal(reference.authorizationCode, 'ABC123')
  assert.equal(Object.hasOwn(reference, 'accountNumber'), false)
  assert.equal(Object.hasOwn(reference, 'voucher'), false)
})

test('mock terminal sale converts totals and returns an approved reference', async () => {
  const event = createMockEvent({
    runtimeConfig: {
      verifonePosEnabled: true,
      verifonePosDriver: 'mock',
      verifonePosAmountMultiplier: 100,
      verifonePosMockApprovalCode: 'APPROVED',
    },
  })

  const reference = await runPaymentTerminalSale(event, {
    total: 12.34,
    ticket: buildTerminalTicket(123456),
  })

  assert.equal(toTerminalAmount(12.34, 100), 1234)
  assert.equal(reference.status, 'approved')
  assert.equal(reference.provider, 'mock-verifone')
  assert.equal(reference.ticket, '123456')
  assert.equal(reference.authorizationCode, 'APPROVED')
  assert.equal(reference.amount, 1234)
})
