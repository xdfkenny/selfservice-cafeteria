// AGENT 4 — announcements.ts
import type { H3Event } from 'h3'
import { getOrFetch } from './p2pCache'
import { getP2PCacheReadyHandler, getP2PSocketManager } from './p2pRuntime'

export interface KioskAnnouncement {
  id: string
  messageKey: string
  tone: 'info' | 'accent' | 'support'
}

const DEFAULT_ANNOUNCEMENTS: KioskAnnouncement[] = [
  { id: 'help', messageKey: 'idle.announcements.help', tone: 'support' },
  { id: 'special', messageKey: 'idle.announcements.special', tone: 'accent' },
  { id: 'combo', messageKey: 'idle.announcements.combo', tone: 'accent' },
  { id: 'healthy', messageKey: 'idle.announcements.healthy', tone: 'info' },
]

export async function getSharedAnnouncements(event: H3Event): Promise<KioskAnnouncement[]> {
  const config = useRuntimeConfig(event)
  const sharedSecret = String(config.p2pSecret || '')

  const result = await getOrFetch<KioskAnnouncement[]>(
    'announcements',
    async () => DEFAULT_ANNOUNCEMENTS,
    300,
    {
      broadcastCacheNeed: (resource, requestId) => {
        const manager = getP2PSocketManager()
        if (manager?.broadcast) {
          manager.broadcast({
            type: 'cache:need',
            resource,
            requestId,
            nodeId: '',
            timestamp: Date.now(),
          })
        }
      },
      broadcastCacheReady: (resource, requestId, versionHash) => {
        const manager = getP2PSocketManager()
        if (manager?.broadcast) {
          manager.broadcast({
            type: 'cache:ready',
            resource,
            requestId,
            versionHash,
            timestamp: Date.now(),
          })
        }
      },
      waitForCacheReady: async (requestId, timeoutMs) => {
        const globalHandler = getP2PCacheReadyHandler()
        if (typeof globalHandler?.registerWaiter === 'function') {
          return globalHandler.registerWaiter(requestId, timeoutMs)
        }
        return null
      },
      requestFromPeer: async (resource, nodeId) => {
        const { usePeerState } = await import('./p2pPeerState')
        const { requestFromPeer: doRequest } = await import('./p2pClient')
        const peerState = usePeerState()
        const peer = peerState.get(nodeId)
        if (!peer) {
          peerState.recordFailure(nodeId)
          return null
        }

        const entry = await doRequest<KioskAnnouncement[]>(resource, peer, sharedSecret)
        if (entry) {
          peerState.recordSuccess(nodeId)
        } else {
          peerState.recordFailure(nodeId)
        }
        return entry
      },
    }
  )

  return result.data
}
