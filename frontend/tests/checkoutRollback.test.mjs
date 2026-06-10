import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createMockEvent, installH3Mocks } from './helpers/h3Mocks.mjs'
import './helpers/registerSharedAlias.mjs'

installH3Mocks()

function installUnrefTimeouts() {
  const originalSetTimeout = globalThis.setTimeout
  globalThis.setTimeout = (...args) => {
    const timer = originalSetTimeout(...args)
    timer.unref?.()
    return timer
  }
  return () => {
    globalThis.setTimeout = originalSetTimeout
  }
}

function productFixture() {
  return {
    id: 'meal-1',
    name: { en: 'Test Meal', es: 'Test Meal', fr: 'Test Meal', zh: 'Test Meal' },
    description: { en: 'Test Meal', es: 'Test Meal', fr: 'Test Meal', zh: 'Test Meal' },
    price: 10,
    category: 'hot-meals',
    image: '/images/placeholder-product.svg',
    stock: 10,
    portionSizes: [
      { key: 'regular', label: { en: 'Regular', es: 'Regular', fr: 'Regular', zh: 'Regular' }, priceModifier: 0 },
    ],
    allergens: [],
    dietary: [],
    nutrition: { calories: 100, protein: 5, carbs: 10, fat: 3, sodium: 100, sugar: 1 },
    isMealOfTheDay: false,
    isCombo: false,
    preparationTimeMinutes: 5,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

function cartFixture() {
  return {
    items: [
      {
        productId: 'meal-1',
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

test('checkout restores face balance when order persistence fails', async () => {
  const appRoot = await mkdtemp(join(tmpdir(), 'kiosk-checkout-app-'))
  const dataRoot = await mkdtemp(join(tmpdir(), 'kiosk-checkout-data-'))
  process.env.KIOSK_ROOT = appRoot
  process.env.KIOSK_DATA_ROOT = dataRoot

  const { initP2PCache, setCached } = await import('../server/utils/p2pCache.ts')
  const { upsertFaceRecord, readFaceRecords } = await import('../server/utils/faceDb.ts')
  const { default: checkoutHandler } = await import('../server/api/orders/index.post.ts')

  await initP2PCache(join(dataRoot, 'data', 'p2p-cache'))
  await setCached('products', [productFixture()], 60)
  await upsertFaceRecord({
    userId: 'student-rollback',
    name: 'Rollback Student',
    grade: '5',
    pin: '1234',
    balance: 100,
    descriptor: [0.1, 0.2, 0.3],
    engine: 'test',
  })

  await mkdir(join(dataRoot, 'data'), { recursive: true })
  await writeFile(join(dataRoot, 'data', 'orders.json'), '[]\n', 'utf-8')
  await mkdir(join(dataRoot, 'data', 'orders.json.journal'), { recursive: true })

  const event = createMockEvent()
  event.body = {
    userId: 'student-rollback',
    cart: cartFixture(),
  }

  const restoreTimeouts = installUnrefTimeouts()
  try {
    await assert.rejects(
      () => checkoutHandler(event),
      /Failed to atomically write/,
    )
  } finally {
    restoreTimeouts()
  }

  const records = await readFaceRecords()
  assert.equal(records.length, 1)
  assert.equal(records[0].userId, 'student-rollback')
  assert.equal(records[0].balance, 100)
})
