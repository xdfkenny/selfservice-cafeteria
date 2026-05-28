// AGENT 1 — p2pPeerState.ts
import type { PeerInfo } from './p2pTypes'
import { PEER_STALE_MS, PEER_DEAD_MS } from 'shared/constants/p2p'

type PeerEventCallback = (peer: PeerInfo) => void

export class PeerState {
  private peers: Map<string, PeerInfo> = new Map()
  private listeners: {
    'peer:join': PeerEventCallback[]
    'peer:leave': PeerEventCallback[]
  } = {
    'peer:join': [],
    'peer:leave': [],
  }

  on(event: 'peer:join' | 'peer:leave', cb: PeerEventCallback): void {
    this.listeners[event].push(cb)
  }

  add(peer: PeerInfo): void {
    const existing = this.peers.get(peer.nodeId)
    const isNew = !existing
    peer.lastSeen = Date.now()
    peer.isAlive = true
    this.peers.set(peer.nodeId, peer)
    if (isNew) {
      for (const cb of this.listeners['peer:join']) {
        cb(peer)
      }
    }
  }

  remove(nodeId: string): void {
    const peer = this.peers.get(nodeId)
    if (!peer) return
    this.peers.delete(nodeId)
    for (const cb of this.listeners['peer:leave']) {
      cb(peer)
    }
  }

  markAlive(nodeId: string): void {
    const peer = this.peers.get(nodeId)
    if (!peer) return
    peer.lastSeen = Date.now()
    peer.isAlive = true
  }

  get(nodeId: string): PeerInfo | undefined {
    return this.peers.get(nodeId)
  }

  getAll(): PeerInfo[] {
    return Array.from(this.peers.values())
  }

  getAlive(): PeerInfo[] {
    return Array.from(this.peers.values()).filter((p) => p.isAlive)
  }

  get size(): number {
    return this.peers.size
  }

  has(nodeId: string): boolean {
    return this.peers.has(nodeId)
  }

  cleanupStale(): void {
    const now = Date.now()
    for (const [nodeId, peer] of this.peers) {
      const age = now - peer.lastSeen
      if (age > PEER_DEAD_MS) {
        this.remove(nodeId)
      } else if (age > PEER_STALE_MS) {
        peer.isAlive = false
      }
    }
  }
}

let instance: PeerState | null = null

export function usePeerState(): PeerState {
  if (!instance) instance = new PeerState()
  return instance
}
