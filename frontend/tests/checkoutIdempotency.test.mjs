import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createMockEvent, installH3Mocks } from './helpers/h3Mocks.mjs'
import './helpers/registerSharedAlias.mjs'

installH3Mocks()

function cartFixture() {
  return {
    items: [
      {
        productId: 'prod-1',
        name: { en: 'Client Name' },
        image: '/client-image.svg',
        portion: 'regular',
        quantity: 1,
        unitPrice: 1,
        customizations: [],
        allergens: [],
        nutrition: { calories: 0, protein: 0, carbs: 0, fat: 0, sodium: 0, sugar: 0 },
      },
    ],
    subtotal: 1,
    discounts: [],
    tax: 0,
    total: 1,
    totalCalories: 0,
    totalProtein: 0,
    totalCarbs: 0,
    totalFat: 0,
  }
}

function checkoutEvent(idempotencyKey) {
  const event = createMockEvent({
    runtimeConfig: {
      public: { productServiceMode: 'local' },
    },
    requestHeaders: {
      'idempotency-key': idempotencyKey,
    },
  })
  event.body = {
    userId: 'student-idempotent',
    cart: cartFixture(),
  }
  return event
}

test('balance checkout replays explicit idempotency key without duplicate debit or order', async () => {
  const appRoot = await mkdtemp(join(tmpdir(), 'kiosk-checkout-idem-app-'))
  const dataRoot = await mkdtemp(join(tmpdir(), 'kiosk-checkout-idem-data-'))
  process.env.KIOSK_ROOT = appRoot
  process.env.KIOSK_DATA_ROOT = dataRoot

  const { upsertFaceRecord, readFaceRecords } = await import('../server/utils/faceDb.ts?checkoutIdempotencyTests')
  const { readOrders } = await import('../server/utils/orderData.ts?checkoutIdempotencyTests')
  const { default: checkoutHandler } = await import('../server/api/orders/index.post.ts?checkoutIdempotencyTests')

  await upsertFaceRecord({
    userId: 'student-idempotent',
    name: 'Idempotent Student',
    grade: '5',
    pin: '1234',
    balance: 100,
    descriptor: [0.1, 0.2, 0.3],
    engine: 'test',
  })

  const first = await checkoutHandler(checkoutEvent('checkout-key-1'))
  const second = await checkoutHandler(checkoutEvent('checkout-key-1'))

  assert.equal(second.id, first.id)
  assert.equal(first.total, 6.5)

  const orders = await readOrders()
  assert.equal(orders.length, 1)
  assert.equal(orders[0].id, first.id)
  assert.equal(orders[0].idempotencyKey, first.idempotencyKey)

  const records = await readFaceRecords()
  assert.equal(records.length, 1)
  assert.equal(records[0].balance, 93.5)
})
