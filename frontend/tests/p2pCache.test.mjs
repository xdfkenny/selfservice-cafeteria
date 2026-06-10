import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import './helpers/registerSharedAlias.mjs'

const {
  getCached,
  getP2PCacheDebugState,
  getOrFetch,
  initP2PCache,
  removeCached,
  setCached,
  setCachedEntry,
  shouldUsePeerCacheEntry,
} = await import('../server/utils/p2pCache.ts?p2pCacheTests')

await initP2PCache(await mkdtemp(join(tmpdir(), 'kiosk-p2p-cache-')))

function entry(data, versionHash, fetchedAt) {
  return {
    data,
    versionHash,
    fetchedAt,
    ttl: 60,
  }
}

function peerDeps({ resource, localDuringPeerPull, peerEntry }) {
  return {
    broadcastCacheNeed() {},
    broadcastCacheReady() {
      throw new Error('origin fetch should not broadcast when peer data is used')
    },
    waitForCacheReady: async () => ({ nodeId: 'peer-a', versionHash: peerEntry.versionHash }),
    requestFromPeer: async () => {
      await setCachedEntry(resource, localDuringPeerPull)
      return peerEntry
    },
  }
}

function fallbackPeerDeps({ peerEntry }) {
  let originBroadcasts = 0
  return {
    deps: {
      broadcastCacheNeed() {},
      broadcastCacheReady() {
        originBroadcasts += 1
      },
      waitForCacheReady: async () => ({ nodeId: 'peer-a', versionHash: peerEntry.versionHash }),
      requestFromPeer: async () => peerEntry,
    },
    getOriginBroadcasts: () => originBroadcasts,
  }
}

test('getOrFetch keeps fresher local cache when peer data is older', async () => {
  const resource = `products-local-fresher-${Date.now()}`
  const localEntry = entry([{ id: 'local' }], 'local-newer', Date.now())
  const peerEntry = entry([{ id: 'peer' }], 'peer-older', localEntry.fetchedAt - 1_000)

  const result = await getOrFetch(
    resource,
    async () => {
      throw new Error('origin fetch should not run')
    },
    60,
    peerDeps({ resource, localDuringPeerPull: localEntry, peerEntry }),
  )

  assert.equal(result.versionHash, 'local-newer')
  assert.deepEqual(result.data, [{ id: 'local' }])
  assert.deepEqual(await getCached(resource), localEntry)
})

test('getOrFetch stores peer cache when peer data is fresher than local', async () => {
  const resource = `products-peer-fresher-${Date.now()}`
  const localEntry = entry([{ id: 'local' }], 'local-older', Date.now() - 1_000)
  const peerEntry = entry([{ id: 'peer' }], 'peer-newer', Date.now())

  const result = await getOrFetch(
    resource,
    async () => {
      throw new Error('origin fetch should not run')
    },
    60,
    peerDeps({ resource, localDuringPeerPull: localEntry, peerEntry }),
  )

  assert.equal(result.versionHash, 'peer-newer')
  assert.deepEqual(result.data, [{ id: 'peer' }])
  assert.deepEqual(await getCached(resource), peerEntry)
})

test('removeCached clears access bookkeeping and eviction timer', async () => {
  const resource = `products-remove-${Date.now()}`

  await setCached(resource, [{ id: 'temporary' }], 60)
  let debug = getP2PCacheDebugState()
  assert.equal(debug.accessOrder.includes(resource), true)
  assert.equal(debug.timers.includes(resource), true)

  await removeCached(resource)
  debug = getP2PCacheDebugState()
  assert.equal(debug.accessOrder.includes(resource), false)
  assert.equal(debug.timers.includes(resource), false)
  assert.equal(await getCached(resource), null)
})

test('peer cache comparison rejects expired peer entries', () => {
  const peerEntry = {
    data: [{ id: 'expired-peer' }],
    versionHash: 'expired-peer',
    fetchedAt: Date.now() - 120_000,
    ttl: 30,
  }

  assert.equal(shouldUsePeerCacheEntry(null, peerEntry), false)
})

test('getOrFetch falls back to origin when peer cache is expired', async () => {
  const resource = `products-expired-peer-${Date.now()}`
  const peerEntry = {
    data: [{ id: 'expired-peer' }],
    versionHash: 'expired-peer',
    fetchedAt: Date.now() - 120_000,
    ttl: 30,
  }
  const { deps, getOriginBroadcasts } = fallbackPeerDeps({ peerEntry })

  const result = await getOrFetch(
    resource,
    async () => [{ id: 'origin' }],
    60,
    deps,
  )

  assert.notEqual(result.versionHash, 'expired-peer')
  assert.deepEqual(result.data, [{ id: 'origin' }])
  assert.equal(getOriginBroadcasts(), 1)
  assert.deepEqual((await getCached(resource))?.data, [{ id: 'origin' }])
})

test('getOrFetch falls back to origin when peer cache has invalid ttl', async () => {
  const resource = `products-invalid-peer-${Date.now()}`
  const peerEntry = {
    data: [{ id: 'invalid-peer' }],
    versionHash: 'invalid-peer',
    fetchedAt: Date.now(),
    ttl: 0,
  }
  const { deps, getOriginBroadcasts } = fallbackPeerDeps({ peerEntry })

  const result = await getOrFetch(
    resource,
    async () => [{ id: 'origin' }],
    60,
    deps,
  )

  assert.notEqual(result.versionHash, 'invalid-peer')
  assert.deepEqual(result.data, [{ id: 'origin' }])
  assert.equal(getOriginBroadcasts(), 1)
})
