import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import './helpers/registerSharedAlias.mjs'

test('health snapshot reports worker, peer, order, and printer status', async () => {
  const appRoot = await mkdtemp(join(tmpdir(), 'kiosk-health-app-'))
  const dataRoot = await mkdtemp(join(tmpdir(), 'kiosk-health-data-'))
  process.env.KIOSK_ROOT = appRoot
  process.env.KIOSK_DATA_ROOT = dataRoot
  process.env.KIOSK_RECEIPT_PRINTER_ENABLED = 'true'
  process.env.KIOSK_RECEIPT_PRINTER_DRIVER = 'mock'

  const { usePeerState } = await import('../server/utils/p2pPeerState.ts')
  const { getHealthSnapshot } = await import('../server/utils/health.ts?healthTests')

  const createdAt = '2026-06-09T12:00:00.000Z'
  await mkdir(join(dataRoot, 'data'), { recursive: true })
  await writeFile(join(dataRoot, 'data', 'orders.json'), JSON.stringify([
    {
      id: 'order-health',
      userId: 'student-health',
      items: [
        {
          productId: 'meal-1',
          name: { en: 'Health Meal' },
          image: '/images/placeholder-product.svg',
          portion: 'regular',
          quantity: 1,
          unitPrice: 12,
          customizations: [],
          allergens: [],
          nutrition: { calories: 0, protein: 0, carbs: 0, fat: 0, sodium: 0, sugar: 0 },
        },
      ],
      subtotal: 12,
      discounts: [],
      tax: 0,
      total: 12,
      paymentMethod: 'balance',
      status: 'pending',
      orderNumber: 'ORD-20260609-0001',
      createdAt,
    },
  ], null, 2), 'utf-8')

  usePeerState().add({
    nodeId: 'peer-health',
    ip: '127.0.0.1',
    port: 3000,
    p2pPort: 3001,
    version: 'test',
    lastSeen: Date.now(),
    isAlive: true,
  })

  const snapshot = await getHealthSnapshot()

  assert.equal(snapshot.ok, true)
  assert.equal(snapshot.faceWorker.alive, false)
  assert.equal(snapshot.p2p.peerCount, 1)
  assert.equal(snapshot.p2p.alivePeerCount, 1)
  assert.equal(snapshot.orders.total, 1)
  assert.equal(snapshot.orders.lastOrderTimestamp, createdAt)
  assert.equal(snapshot.receiptPrinter.available, true)
  assert.equal(snapshot.receiptPrinter.driver, 'mock')
})
