import { getFaceWorkerStatus } from './facePython'
import { readOrders } from './orderData'
import { usePeerState } from './p2pPeerState'
import { getReceiptPrinterStatus } from './receiptPrinter'

export interface HealthSnapshot {
  ok: boolean
  generatedAt: string
  uptimeSeconds: number
  faceWorker: ReturnType<typeof getFaceWorkerStatus>
  p2p: {
    peerCount: number
    alivePeerCount: number
  }
  orders: {
    total: number
    lastOrderTimestamp: string | null
  }
  receiptPrinter: ReturnType<typeof getReceiptPrinterStatus>
}

export async function getHealthSnapshot(): Promise<HealthSnapshot> {
  const [orders, faceWorker] = await Promise.all([
    readOrders(),
    Promise.resolve(getFaceWorkerStatus()),
  ])
  const peerState = usePeerState()
  const lastOrderTimestamp = orders
    .map(order => order.createdAt)
    .filter(Boolean)
    .sort()
    .at(-1) ?? null

  return {
    ok: true,
    generatedAt: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    faceWorker,
    p2p: {
      peerCount: peerState.size,
      alivePeerCount: peerState.getAlive().length,
    },
    orders: {
      total: orders.length,
      lastOrderTimestamp,
    },
    receiptPrinter: getReceiptPrinterStatus(),
  }
}
