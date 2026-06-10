import { existsSync, readFileSync } from 'node:fs'
import { networkInterfaces } from 'node:os'
import { createStorage } from 'unstorage'
import fsLiteDriver from 'unstorage/drivers/fs-lite'
import type {
  AdminNetworkCacheResource,
  AdminNetworkCacheStatus,
  AdminNetworkInvalidationResult,
  AdminNetworkOverview,
  AdminNetworkPeer,
  AdminNetworkPeerStatus,
  P2PCacheEntry,
  PeerInfo,
} from 'shared/types'
import { PEER_DEAD_MS, PEER_STALE_MS } from 'shared/constants/p2p'
import { usePeerState } from './p2pPeerState'
import { getP2PSocketManager } from './p2pRuntime'
import { resolveKioskPath } from './runtimePaths'

interface PeerLedgerEntry {
  snapshot: PeerInfo
  firstObservedAt: number
  removedAt?: number
}

const CACHE_BASE_DIR = resolveKioskPath('data', 'p2p-cache')
const NODE_ID_PATH = resolveKioskPath('data', 'p2p-node-id')
const PEER_RETENTION_MS = 15 * 60 * 1000
const CACHE_RESOURCES: Array<{ resource: AdminNetworkCacheResource; label: string }> = [
  { resource: 'products', label: 'Products Cache' },
  { resource: 'announcements', label: 'Announcements Cache' },
]

const storage = createStorage({
  driver: fsLiteDriver({ base: CACHE_BASE_DIR }),
})

const peerLedger = new Map<string, PeerLedgerEntry>()
const invalidationState = {
  lastInvalidatedAt: undefined as number | undefined,
  sequence: 0,
}

function getLocalNodeId(): string {
  try {
    if (existsSync(NODE_ID_PATH)) {
      const value = readFileSync(NODE_ID_PATH, 'utf8').trim()
      if (value) return value
    }
  } catch {
    // fall through to default
  }

  return 'local-node'
}

function getLocalIpAddress(): string {
  const interfaces = networkInterfaces()

  for (const values of Object.values(interfaces)) {
    for (const details of values || []) {
      if (details.family === 'IPv4' && !details.internal) {
        return details.address
      }
    }
  }

  return '127.0.0.1'
}

function getPorts(): { httpPort: number; p2pPort: number } {
  const httpPort = Number(process.env.NITRO_PORT || process.env.PORT || 3000)
  const p2pPort = Number(process.env.P2P_PORT || 3001)

  return {
    httpPort,
    p2pPort,
  }
}

function buildSelfPeer(): AdminNetworkPeer {
  const now = Date.now()
  const ports = getPorts()

  return {
    nodeId: getLocalNodeId(),
    ip: getLocalIpAddress(),
    port: ports.httpPort,
    p2pPort: ports.p2pPort,
    version: process.version,
    isAlive: true,
    status: 'alive',
    lastSeen: now,
    observedAt: now - Math.floor(process.uptime() * 1000),
    uptimeSeconds: Math.max(0, Math.floor(process.uptime())),
    uptimeSource: 'reported',
    isSelf: true,
  }
}

function syncPeerLedger(peers: PeerInfo[], now: number): void {
  const activeIds = new Set<string>()

  for (const peer of peers) {
    activeIds.add(peer.nodeId)

    const existing = peerLedger.get(peer.nodeId)
    peerLedger.set(peer.nodeId, {
      snapshot: { ...peer },
      firstObservedAt: existing?.firstObservedAt ?? Math.min(peer.lastSeen, now),
      removedAt: undefined,
    })
  }

  for (const [nodeId, entry] of peerLedger) {
    if (activeIds.has(nodeId)) continue

    if (!entry.removedAt) {
      entry.removedAt = now
    }

    if (now - entry.removedAt > PEER_RETENTION_MS) {
      peerLedger.delete(nodeId)
    }
  }
}

function classifyPeerStatus(entry: PeerLedgerEntry, now: number): AdminNetworkPeerStatus {
  if (entry.removedAt) return 'dead'

  const age = now - entry.snapshot.lastSeen

  if (age > PEER_DEAD_MS) return 'dead'
  if (!entry.snapshot.isAlive || age > PEER_STALE_MS) return 'stale'

  return 'alive'
}

function toAdminPeer(entry: PeerLedgerEntry, now: number): AdminNetworkPeer {
  const status = classifyPeerStatus(entry, now)
  const health = usePeerState().getHealthSnapshot(entry.snapshot.nodeId)

  return {
    nodeId: entry.snapshot.nodeId,
    ip: entry.snapshot.ip,
    port: entry.snapshot.port,
    p2pPort: entry.snapshot.p2pPort,
    version: entry.snapshot.version || 'unknown',
    isAlive: status === 'alive',
    status,
    healthScore: health?.score,
    healthHealthy: health?.healthy,
    successfulRequests: health?.successfulRequests,
    failedRequests: health?.failedRequests,
    consecutiveFailures: health?.consecutiveFailures,
    lastFailureAt: health?.lastFailureAt || undefined,
    lastSeen: entry.snapshot.lastSeen,
    observedAt: entry.firstObservedAt,
    uptimeSeconds: Math.max(0, Math.floor((now - entry.firstObservedAt) / 1000)),
    uptimeSource: 'observed',
    isSelf: false,
  }
}

function sortPeers(peers: AdminNetworkPeer[]): AdminNetworkPeer[] {
  const weight: Record<AdminNetworkPeerStatus, number> = {
    alive: 0,
    stale: 1,
    dead: 2,
  }

  return peers.sort((a, b) => {
    if (a.isSelf && !b.isSelf) return -1
    if (!a.isSelf && b.isSelf) return 1

    const delta = weight[a.status] - weight[b.status]
    if (delta !== 0) return delta

    return b.lastSeen - a.lastSeen
  })
}

function getItemCount(data: unknown): number | undefined {
  if (Array.isArray(data)) return data.length
  return undefined
}

async function readCacheStatus(resource: AdminNetworkCacheResource, label: string): Promise<AdminNetworkCacheStatus> {
  const now = Date.now()

  try {
    const entry = await storage.getItem<P2PCacheEntry<unknown>>(resource)

    if (!entry) {
      return {
        resource,
        label,
        ttl: 0,
        freshness: 'missing',
        source: 'missing',
      }
    }

    const ageSeconds = Math.max(0, Math.floor((now - entry.fetchedAt) / 1000))
    const expiresAt = entry.fetchedAt + entry.ttl * 1000
    const freshness = now >= expiresAt
      ? 'expired'
      : ageSeconds >= Math.max(1, Math.floor(entry.ttl * 0.66))
        ? 'aging'
        : 'fresh'

    return {
      resource,
      label,
      versionHash: entry.versionHash,
      fetchedAt: entry.fetchedAt,
      ttl: entry.ttl,
      ageSeconds,
      expiresAt,
      freshness,
      itemCount: getItemCount(entry.data),
      source: 'disk',
    }
  } catch {
    return {
      resource,
      label,
      ttl: 0,
      freshness: 'missing',
      source: 'missing',
    }
  }
}

export async function getAdminNetworkOverview(
): Promise<AdminNetworkOverview> {
  const now = Date.now()
  const peerState = usePeerState()
  const currentPeers = peerState.getAll()

  syncPeerLedger(currentPeers, now)

  const peers = sortPeers([
    buildSelfPeer(),
    ...Array.from(peerLedger.values()).map((entry) => toAdminPeer(entry, now)),
  ])

  const caches = await Promise.all(
    CACHE_RESOURCES.map((item) => readCacheStatus(item.resource, item.label))
  )

  const cluster = {
    total: peers.length,
    alive: peers.filter((peer) => peer.status === 'alive').length,
    stale: peers.filter((peer) => peer.status === 'stale').length,
    dead: peers.filter((peer) => peer.status === 'dead').length,
    healthy: peers.every((peer) => peer.status === 'alive'),
  }

  return {
    generatedAt: now,
    cluster,
    peers,
    caches,
    invalidation: { ...invalidationState },
    mode: 'adapter',
  }
}

export async function invalidateAdminNetworkCaches(): Promise<AdminNetworkInvalidationResult> {
  const generatedAt = Date.now()
  const resources = CACHE_RESOURCES.map((item) => item.resource)

  await Promise.all(resources.map((resource) => storage.removeItem(resource).catch(() => {})))

  invalidationState.sequence += 1
  invalidationState.lastInvalidatedAt = generatedAt

  const selfNodeId = getLocalNodeId()
  const manager = getP2PSocketManager()
  const broadcast = manager?.broadcast.bind(manager)

  if (broadcast) {
    for (const resource of resources) {
      broadcast({
        type: 'cache:invalidated',
        resource,
        nodeId: selfNodeId,
        requestId: `admin-invalidate-${resource}-${generatedAt}`,
        timestamp: generatedAt,
      })
    }
  }

  return {
    ok: true,
    generatedAt,
    resources,
    broadcasted: Boolean(broadcast),
    invalidation: { ...invalidationState },
  }
}
