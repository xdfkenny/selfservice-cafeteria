// AGENT 2 — p2pCache.ts
import { createStorage } from 'unstorage'
import fsLiteDriver from 'unstorage/drivers/fs-lite'
import { createHash, randomUUID } from 'node:crypto'
import { mkdirSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import type { P2PCacheEntry } from './p2pTypes'
import { JITTER_MIN_MS, JITTER_MAX_MS, CACHE_NEED_WAIT_MS } from 'shared/constants/p2p'

let storage: ReturnType<typeof createStorage> | null = null

function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function computeVersionHash(data: unknown): string {
  return createHash('sha256').update(JSON.stringify(data)).digest('hex')
}

export async function initP2PCache(dataDir: string): Promise<void> {
  if (storage) return
  const absoluteDir = resolve(dataDir)
  if (!existsSync(absoluteDir)) {
    mkdirSync(absoluteDir, { recursive: true })
  }
  storage = createStorage({
    driver: fsLiteDriver({ base: absoluteDir }),
  })
}

export async function getCached<T>(resource: string): Promise<P2PCacheEntry<T> | null> {
  if (!storage) return null
  try {
    const entry = await storage.getItem<P2PCacheEntry<T>>(resource)
    if (!entry) return null
    const now = Date.now()
    const expiresAt = entry.fetchedAt + entry.ttl * 1000
    if (now >= expiresAt) {
      await storage.removeItem(resource).catch(() => {})
      return null
    }
    return entry
  } catch {
    return null
  }
}

export async function setCachedEntry<T>(resource: string, entry: P2PCacheEntry<T>): Promise<P2PCacheEntry<T>> {
  if (storage) {
    await storage.setItem(resource, entry).catch((err: unknown) => {
      console.warn(`[P2P] Failed to write cache entry for ${resource}:`, err)
    })
  }
  return entry
}

export async function setCached<T>(resource: string, data: T, ttlSeconds: number): Promise<P2PCacheEntry<T>> {
  const versionHash = computeVersionHash(data)
  const entry: P2PCacheEntry<T> = {
    data,
    versionHash,
    fetchedAt: Date.now(),
    ttl: ttlSeconds,
  }
  return setCachedEntry(resource, entry)
}

export async function removeCached(resource: string): Promise<void> {
  if (!storage) return
  await storage.removeItem(resource).catch(() => {})
}

export async function getOrFetch<T>(
  resource: string,
  fetcher: () => Promise<T>,
  ttlSeconds: number,
  deps: {
    broadcastCacheNeed: (resource: string, requestId: string) => void
    broadcastCacheReady: (resource: string, requestId: string, versionHash: string) => void
    waitForCacheReady: (requestId: string, timeoutMs: number) => Promise<{ nodeId: string; versionHash: string } | null>
    requestFromPeer: (resource: string, nodeId: string) => Promise<P2PCacheEntry<T> | null>
  },
): Promise<P2PCacheEntry<T>> {
  const localHit = await getCached<T>(resource)
  if (localHit) return localHit

  const jitterMs = getRandomInt(JITTER_MIN_MS, JITTER_MAX_MS)
  await sleep(jitterMs)

  const recheck = await getCached<T>(resource)
  if (recheck) return recheck

  const requestId = randomUUID()

  deps.broadcastCacheNeed(resource, requestId)

  const signal = await deps.waitForCacheReady(requestId, CACHE_NEED_WAIT_MS)

  if (signal) {
    try {
      const peerEntry = await deps.requestFromPeer(resource, signal.nodeId)
      if (peerEntry) {
        const localAfterPeer = await getCached<T>(resource)
        if (localAfterPeer?.versionHash === peerEntry.versionHash) {
          return localAfterPeer
        }
        if (localAfterPeer && localAfterPeer.fetchedAt >= peerEntry.fetchedAt) {
          return localAfterPeer
        }
        await setCachedEntry(resource, peerEntry)
        return peerEntry
      }
    } catch (err: unknown) {
      console.warn(`[P2P] Peer pull failed for ${resource}:`, err)
    }
  }

  const originData = await fetcher()
  const entry = await setCached(resource, originData, ttlSeconds)
  deps.broadcastCacheReady(resource, requestId, entry.versionHash)
  return entry
}
