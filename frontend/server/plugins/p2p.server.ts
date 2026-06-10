// AGENT 4 — p2p.server.ts
import { defineNitroPlugin } from 'nitropack/runtime/plugin'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { usePeerState } from '../utils/p2pPeerState'
import { startDiscovery } from '../utils/p2pDiscovery'
import { startP2PSocket } from '../utils/p2pSocket'
import { initP2PCache } from '../utils/p2pCache'
import { hasSecureP2PSecret } from '../utils/p2pAuth'
import { setP2PCacheReadyHandler, setP2PSocketManager } from '../utils/p2pRuntime'
import { resolveKioskPath } from '../utils/runtimePaths'
import { HEARTBEAT_INTERVAL_MS } from '../../../shared/constants/p2p'
import type { P2PServiceConfig, PeerInfo } from '../../../shared/types/p2p'

const cacheReadyWaiters = new Map<string, {
  resolve: (value: { nodeId: string; versionHash: string } | null) => void
  reject: (err: Error) => void
  timer: NodeJS.Timeout
}>()

function registerCacheReadyWaiter(requestId: string, timeoutMs: number): Promise<{ nodeId: string; versionHash: string } | null> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cacheReadyWaiters.delete(requestId)
      resolve(null)
    }, timeoutMs)
    cacheReadyWaiters.set(requestId, { resolve, reject, timer })
  })
}

export default defineNitroPlugin(async (nitroApp) => {
  const runtimeConfig = useRuntimeConfig() as {
    p2pSecret?: string
    public?: {
      p2pEnabled?: boolean
      p2pPort?: number
    }
  }

  const p2pDisabledEnv = process.env.P2P_ENABLED === 'false' || process.env.NUXT_PUBLIC_P2P_ENABLED === 'false'
  const p2pEnabledEnv = process.env.P2P_ENABLED === 'true' || process.env.NUXT_PUBLIC_P2P_ENABLED === 'true'

  if (p2pDisabledEnv) {
    console.log('[P2P] Disabled by P2P_ENABLED=false')
    return
  }

  const sharedSecret = String(runtimeConfig.p2pSecret || '').trim()
  if (!hasSecureP2PSecret(sharedSecret)) {
    if (p2pEnabledEnv) {
      throw new Error('[P2P] P2P_SHARED_SECRET must be set to at least 16 characters when P2P is enabled')
    }
    console.warn('[P2P] Disabled because P2P_SHARED_SECRET is not configured')
    return
  }

  const dataDir = resolveKioskPath('data')
  if (!existsSync(dataDir)) {
    mkdirSync(dataDir, { recursive: true })
  }

  const idPath = resolve(dataDir, 'p2p-node-id')
  let nodeId: string
  if (existsSync(idPath)) {
    nodeId = readFileSync(idPath, 'utf-8').trim()
  } else {
    nodeId = randomUUID()
    writeFileSync(idPath, nodeId, 'utf-8')
  }

  const p2pPort = Number(runtimeConfig.public?.p2pPort) || 3001

  const p2pConfig: P2PServiceConfig = {
    nodeId,
    p2pPort,
    httpPort: Number(process.env.NITRO_PORT || process.env.PORT || 3000),
    sharedSecret,
    dataDir: resolve(dataDir, 'p2p-cache'),
  }

  const peerState = usePeerState()

  await initP2PCache(p2pConfig.dataDir)

  const socketManager = startP2PSocket(p2pConfig, peerState)
  ;(nitroApp as typeof nitroApp & { p2pSocketManager?: typeof socketManager }).p2pSocketManager = socketManager
  setP2PSocketManager(socketManager)

  function handleCacheReady(nodeId: string, requestId: string, versionHash: string) {
    const waiter = cacheReadyWaiters.get(requestId)
    if (waiter) {
      clearTimeout(waiter.timer)
      waiter.resolve({ nodeId, versionHash })
      cacheReadyWaiters.delete(requestId)
    }
  }
  handleCacheReady.registerWaiter = registerCacheReadyWaiter
  setP2PCacheReadyHandler(handleCacheReady)

  peerState.on('peer:join', (peer: PeerInfo) => {
    socketManager.connectToPeer(peer)
  })

  peerState.on('peer:leave', (peer: PeerInfo) => {
    socketManager.disconnectFromPeer(peer.nodeId)
  })

  const discovery = startDiscovery(p2pConfig, (peer) => {
    peerState.add(peer)
  })

  const heartbeatTimer = setInterval(() => {
    socketManager.broadcast({
      type: 'heartbeat',
      nodeId: p2pConfig.nodeId,
      timestamp: Date.now(),
    })
    peerState.cleanupStale()
  }, HEARTBEAT_INTERVAL_MS)

  nitroApp.hooks.hook('close', async () => {
    clearInterval(heartbeatTimer)
    socketManager.broadcast({
      type: 'peer:leave',
      nodeId: p2pConfig.nodeId,
      timestamp: Date.now(),
    })
    discovery.stop()
    await socketManager.stop()
  })
})
