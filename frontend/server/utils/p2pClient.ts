// AGENT 2 — p2pClient.ts
import type { PeerInfo, P2PCacheEntry } from './p2pTypes'
import { generateP2PToken } from './p2pAuth'
import { PEER_TIMEOUT_MS, PEER_RACE_TIMEOUT_MS } from 'shared/constants/p2p'

export interface PeerResponse<T> {
  peer: PeerInfo
  entry: P2PCacheEntry<T>
}

export function buildP2PHeaders(sharedSecret: string): Record<string, string> {
  if (!sharedSecret) {
    return {}
  }
  return { 'X-P2P-Token': generateP2PToken(sharedSecret) }
}

export async function requestFromPeer<T>(
  resource: string,
  peer: PeerInfo,
  sharedSecret: string,
): Promise<P2PCacheEntry<T> | null> {
  const url = `http://${peer.ip}:${peer.port}/api/p2p/${resource}`

  try {
    const response = await fetch(url, {
      headers: buildP2PHeaders(sharedSecret),
      signal: AbortSignal.timeout(PEER_TIMEOUT_MS),
    })

    if (response.status === 204) {
      return null
    }

    if (response.status === 401) {
      console.warn(`[P2P] Suspicious — peer ${peer.nodeId} returned 401 for ${resource}`)
      return null
    }

    if (!response.ok) {
      console.warn(`[P2P] Peer ${peer.nodeId} returned ${response.status} for ${resource}`)
      return null
    }

    const body = (await response.json()) as P2PCacheEntry<T>
    const peerVersionHash = response.headers.get('X-P2P-Version-Hash') || ''
    const peerFetchedAt = Number.parseInt(response.headers.get('X-P2P-Fetched-At') || '', 10)

    if (
      typeof body !== 'object' ||
      body === null ||
      !('data' in body) ||
      typeof body.versionHash !== 'string' ||
      typeof body.fetchedAt !== 'number' ||
      typeof body.ttl !== 'number'
    ) {
      console.warn(`[P2P] Peer ${peer.nodeId} returned malformed P2PCacheEntry for ${resource}`)
      return null
    }

    if (!peerVersionHash || !Number.isFinite(peerFetchedAt) || peerFetchedAt <= 0) {
      console.warn(`[P2P] Peer ${peer.nodeId} returned incomplete cache headers for ${resource}`)
      return null
    }

    if (body.versionHash !== peerVersionHash || body.fetchedAt !== peerFetchedAt) {
      console.warn(`[P2P] Peer ${peer.nodeId} returned mismatched cache metadata for ${resource}`)
      return null
    }

    return body
  } catch (error: unknown) {
    if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
      return null
    }
    const message = error instanceof Error ? error.message : String(error)
    console.warn(`[P2P] Network error fetching ${resource} from ${peer.nodeId}: ${message}`)
    return null
  }
}

export async function requestFromPeers<T>(
  resource: string,
  peers: PeerInfo[],
  sharedSecret: string,
): Promise<PeerResponse<T> | null> {
  const alivePeers = peers.filter(p => p.isAlive)
  if (alivePeers.length === 0) return null

  const timeoutPromise = new Promise<null>(resolve => setTimeout(() => resolve(null), PEER_RACE_TIMEOUT_MS))

  const peerPromises = alivePeers.map(async (peer): Promise<PeerResponse<T> | null> => {
    const entry = await requestFromPeer<T>(resource, peer, sharedSecret)
    if (entry) return { peer, entry }
    return null
  })

  const result = await Promise.race([...peerPromises, timeoutPromise])
  return result
}
