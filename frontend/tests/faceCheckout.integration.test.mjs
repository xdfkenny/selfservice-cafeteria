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
    name: { en: 'Integration Meal', es: 'Integration Meal', fr: 'Integration Meal', zh: 'Integration Meal' },
    description: { en: 'Integration Meal', es: 'Integration Meal', fr: 'Integration Meal', zh: 'Integration Meal' },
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
        customizations: ['ignored-client-option'],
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

async function writeFakeFaceWorker(appRoot) {
  const workerDir = join(appRoot, 'server', 'python')
  await mkdir(workerDir, { recursive: true })
  const workerPath = join(workerDir, 'face_service.py')
  await writeFile(workerPath, `
console.log(JSON.stringify({ ok: true, engine: 'test-face-worker' }))
let buffer = ''
process.stdin.setEncoding('utf8')
process.stdin.on('data', (chunk) => {
  buffer += chunk
  let index
  while ((index = buffer.indexOf('\\n')) !== -1) {
    const line = buffer.slice(0, index).trim()
    buffer = buffer.slice(index + 1)
    if (!line) continue
    const payload = JSON.parse(line)
    const descriptor = Array.isArray(payload.descriptor) && payload.descriptor.length
      ? payload.descriptor
      : [0.1, 0.2, 0.3]
    console.log(JSON.stringify({
      ok: true,
      engine: 'test-face-worker',
      descriptor,
      dimension: descriptor.length,
      faceDetected: true
    }))
  }
})
setInterval(() => {}, 1000)
`, 'utf-8')
}

async function waitForFaceWorkerReady(getFaceWorkerStatus) {
  for (let attempt = 0; attempt < 50; attempt++) {
    if (getFaceWorkerStatus().ready) {
      return
    }
    await new Promise(resolve => setTimeout(resolve, 50))
  }
  assert.fail('fake face worker did not become ready')
}

test('face enrollment can checkout and persist an order', async () => {
  const appRoot = await mkdtemp(join(tmpdir(), 'kiosk-face-app-'))
  const dataRoot = await mkdtemp(join(tmpdir(), 'kiosk-face-data-'))
  process.env.KIOSK_ROOT = appRoot
  process.env.KIOSK_DATA_ROOT = dataRoot
  process.env.KIOSK_PYTHON_EXE = process.execPath

  await writeFakeFaceWorker(appRoot)

  const { initP2PCache, setCached } = await import('../server/utils/p2pCache.ts')
  const { readFaceRecords } = await import('../server/utils/faceDb.ts')
  const { readOrders } = await import('../server/utils/orderData.ts')
  const {
    warmupFaceWorker,
    getFaceWorkerStatus,
    shutdownFaceWorker,
  } = await import('../server/utils/facePython.ts')
  const { default: enrollFaceHandler } = await import('../server/api/admin/faces/index.post.ts')
  const { default: checkoutHandler } = await import('../server/api/orders/index.post.ts')

  try {
    warmupFaceWorker()
    await waitForFaceWorkerReady(getFaceWorkerStatus)

    await initP2PCache(join(dataRoot, 'data', 'p2p-cache'))
    await setCached('products', [productFixture()], 60)

    const enrollEvent = createMockEvent({ adminUsername: 'admin' })
    enrollEvent.body = {
      userId: 'student-integration',
      name: 'Integration Student',
      grade: '5',
      pin: '1234',
      balance: 50,
      descriptor: [0.11, 0.22, 0.33],
    }

    const enrollment = await enrollFaceHandler(enrollEvent)
    assert.equal(enrollment.face.userId, 'student-integration')
    assert.equal(enrollment.face.descriptorLength, 3)
    assert.equal(enrollment.face.hasPin, true)

    const checkoutEvent = createMockEvent()
    checkoutEvent.body = {
      userId: 'student-integration',
      cart: cartFixture(),
    }

    const restoreTimeouts = installUnrefTimeouts()
    let order
    try {
      order = await checkoutHandler(checkoutEvent)
    } finally {
      restoreTimeouts()
    }

    assert.equal(order.userId, 'student-integration')
    assert.equal(order.total, 12)
    assert.equal(order.items[0].name.en, 'Integration Meal')
    assert.equal(order.items[0].customizations.length, 1)

    const records = await readFaceRecords()
    assert.equal(records.length, 1)
    assert.equal(records[0].balance, 38)

    const orders = await readOrders()
    assert.equal(orders.length, 1)
    assert.equal(orders[0].id, order.id)
    assert.equal(orders[0].total, 12)
  } finally {
    shutdownFaceWorker()
  }
})
