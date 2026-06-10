// AGENT 2 — p2pCache.ts
import { createStorage } from 'unstorage'
import fsLiteDriver from 'unstorage/drivers/fs-lite'
import { createHash, randomUUID } from 'node:crypto'
import { mkdirSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import type { P2PCacheEntry } from './p2pTypes'
import { JITTER_MIN_MS, JITTER_MAX_MS, CACHE_NEED_WAIT_MS } from 'shared/constants/p2p'

export type P2PCacheFetchSource = 'local-cache' | 'peer-cache' | 'origin'

export interface P2PCacheFetchResult<T> {
  entry: P2PCacheEntry<T>
  source: P2PCacheFetchSource
}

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
      await removeCachedInternal(resource)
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
    touchAccessOrder(resource)
    scheduleEviction(resource, entry.ttl)
    evictIfNeeded()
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
  await removeCachedInternal(resource)
}

export function getP2PCacheDebugState(): { accessOrder: string[]; timers: string[] } {
  return {
    accessOrder: [...accessOrder],
    timers: [...evictionTimers.keys()],
  }
}

export function shouldUsePeerCacheEntry<T>(
  localEntry: P2PCacheEntry<T> | null,
  peerEntry: P2PCacheEntry<T>,
): boolean {
  if (!isUsableCacheEntry(peerEntry)) return false
  if (!localEntry) return true
  if (localEntry.versionHash === peerEntry.versionHash) return false
  return peerEntry.fetchedAt > localEntry.fetchedAt
}

export function isUsableCacheEntry<T>(
  entry: P2PCacheEntry<T>,
  now: number = Date.now(),
): boolean {
  if (!entry || typeof entry.versionHash !== 'string' || !entry.versionHash.trim()) {
    return false
  }
  if (!Number.isFinite(entry.fetchedAt) || !Number.isFinite(entry.ttl) || entry.ttl <= 0) {
    return false
  }

  return now < entry.fetchedAt + entry.ttl * 1000
}

const CACHE_MAX_ENTRIES = 50
const CACHE_EVICTION_TARGET = 40
const MAX_EVICTION_DELAY_MS = 24 * 60 * 60 * 1000

const accessOrder: string[] = []
const evictionTimers = new Map<string, NodeJS.Timeout>()

function touchAccessOrder(resource: string): void {
  const idx = accessOrder.indexOf(resource)
  if (idx !== -1) accessOrder.splice(idx, 1)
  accessOrder.push(resource)
}

function forgetAccessOrder(resource: string): void {
  const idx = accessOrder.indexOf(resource)
  if (idx !== -1) accessOrder.splice(idx, 1)
}

function clearEvictionTimer(resource: string): void {
  const existing = evictionTimers.get(resource)
  if (existing) {
    clearTimeout(existing)
    evictionTimers.delete(resource)
  }
}

async function removeCachedInternal(resource: string): Promise<void> {
  forgetAccessOrder(resource)
  clearEvictionTimer(resource)
  await storage?.removeItem(resource).catch(() => {})
}

function evictIfNeeded(): void {
  if (accessOrder.length <= CACHE_MAX_ENTRIES) return
  const toEvict = accessOrder.slice(0, accessOrder.length - CACHE_EVICTION_TARGET)
  accessOrder.splice(0, toEvict.length)
  for (const resource of toEvict) {
    void removeCachedInternal(resource)
  }
}

function scheduleEviction(resource: string, ttlSeconds: number): void {
  clearEvictionTimer(resource)
  const delayMs = Math.min(Math.max(1, ttlSeconds * 1000 * 2), MAX_EVICTION_DELAY_MS)
  const timer = setTimeout(() => {
    void removeCachedInternal(resource)
  }, delayMs)
  timer.unref?.()
  evictionTimers.set(resource, timer)
}

export async function getOrFetchWithSource<T>(
  resource: string,
  fetcher: () => Promise<T>,
  ttlSeconds: number,
  deps: {
    broadcastCacheNeed: (resource: string, requestId: string) => void
    broadcastCacheReady: (resource: string, requestId: string, versionHash: string) => void
    waitForCacheReady: (requestId: string, timeoutMs: number) => Promise<{ nodeId: string; versionHash: string } | null>
    requestFromPeer: (resource: string, nodeId: string) => Promise<P2PCacheEntry<T> | null>
  },
): Promise<P2PCacheFetchResult<T>> {
  const localHit = await getCached<T>(resource)
  if (localHit) {
    touchAccessOrder(resource)
    return { entry: localHit, source: 'local-cache' }
  }

  const jitterMs = getRandomInt(JITTER_MIN_MS, JITTER_MAX_MS)
  await sleep(jitterMs)

  const recheck = await getCached<T>(resource)
  if (recheck) {
    touchAccessOrder(resource)
    return { entry: recheck, source: 'local-cache' }
  }

  const requestId = randomUUID()

  deps.broadcastCacheNeed(resource, requestId)

  const signal = await deps.waitForCacheReady(requestId, CACHE_NEED_WAIT_MS)

  if (signal) {
    try {
      const peerEntry = await deps.requestFromPeer(resource, signal.nodeId)
      if (peerEntry && isUsableCacheEntry(peerEntry)) {
        const localAfterPeer = await getCached<T>(resource)
        if (localAfterPeer?.versionHash === peerEntry.versionHash) {
          touchAccessOrder(resource)
          return { entry: localAfterPeer, source: 'local-cache' }
        }
        if (localAfterPeer && !shouldUsePeerCacheEntry(localAfterPeer, peerEntry)) {
          touchAccessOrder(resource)
          return { entry: localAfterPeer, source: 'local-cache' }
        }
        await setCachedEntry(resource, peerEntry)
        return { entry: peerEntry, source: 'peer-cache' }
      }
    } catch (err: unknown) {
      console.warn(`[P2P] Peer pull failed for ${resource}:`, err)
    }
  }

  const originData = await fetcher()
  const entry = await setCached(resource, originData, ttlSeconds)
  deps.broadcastCacheReady(resource, requestId, entry.versionHash)
  return { entry, source: 'origin' }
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
  const result = await getOrFetchWithSource(resource, fetcher, ttlSeconds, deps)
  return result.entry
}
