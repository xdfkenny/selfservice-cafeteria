// AGENT 1 — p2pPeerState.ts
import type { PeerInfo } from './p2pTypes'
import { PEER_STALE_MS, PEER_DEAD_MS } from 'shared/constants/p2p'

type PeerEventCallback = (peer: PeerInfo) => void

export interface PeerHealth {
  successfulRequests: number
  failedRequests: number
  lastFailureAt: number
  consecutiveFailures: number
  score: number // 0-100, higher = healthier
}

export interface PeerHealthSnapshot extends PeerHealth {
  healthy: boolean
}

export class PeerState {
  private peers: Map<string, PeerInfo> = new Map()
  private health: Map<string, PeerHealth> = new Map()
  private listeners: {
    'peer:join': PeerEventCallback[]
    'peer:leave': PeerEventCallback[]
  } = {
    'peer:join': [],
    'peer:leave': [],
  }

  private static readonly INITIAL_SCORE = 70
  private static readonly SCORE_RECOVERY_PER_SUCCESS = 5
  private static readonly SCORE_PENALTY_PER_FAILURE = 15
  private static readonly SCORE_FLOOR = 0
  private static readonly SCORE_CEILING = 100
  private static readonly MIN_HEALTHY_SCORE = 40
  private static readonly CONSECUTIVE_FAILURE_RESET = 3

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
      this.health.set(peer.nodeId, {
        successfulRequests: 0,
        failedRequests: 0,
        lastFailureAt: 0,
        consecutiveFailures: 0,
        score: PeerState.INITIAL_SCORE,
      })
      for (const cb of this.listeners['peer:join']) {
        cb(peer)
      }
    }
  }

  remove(nodeId: string): void {
    const peer = this.peers.get(nodeId)
    if (!peer) return
    this.peers.delete(nodeId)
    this.health.delete(nodeId)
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

  recordSuccess(nodeId: string): void {
    const h = this.health.get(nodeId)
    if (!h) return
    h.successfulRequests++
    h.consecutiveFailures = 0
    h.score = Math.min(PeerState.SCORE_CEILING, h.score + PeerState.SCORE_RECOVERY_PER_SUCCESS)
  }

  recordFailure(nodeId: string): void {
    const h = this.health.get(nodeId)
    if (!h) return
    h.failedRequests++
    h.lastFailureAt = Date.now()
    h.consecutiveFailures++
    h.score = Math.max(PeerState.SCORE_FLOOR, h.score - PeerState.SCORE_PENALTY_PER_FAILURE)
    if (h.consecutiveFailures >= PeerState.CONSECUTIVE_FAILURE_RESET) {
      const peer = this.peers.get(nodeId)
      if (peer) peer.isAlive = false
    }
  }

  getHealth(nodeId: string): PeerHealth | undefined {
    return this.health.get(nodeId)
  }

  getHealthSnapshot(nodeId: string): PeerHealthSnapshot | undefined {
    const h = this.health.get(nodeId)
    if (!h) return undefined
    return {
      ...h,
      healthy: h.score >= PeerState.MIN_HEALTHY_SCORE,
    }
  }

  isHealthy(nodeId: string): boolean {
    const h = this.health.get(nodeId)
    return h ? h.score >= PeerState.MIN_HEALTHY_SCORE : false
  }

  get(nodeId: string): PeerInfo | undefined {
    return this.peers.get(nodeId)
  }

  getAll(): PeerInfo[] {
    return Array.from(this.peers.values())
  }

  getAlive(): PeerInfo[] {
    return Array.from(this.peers.values()).filter((p) => p.isAlive && this.isHealthy(p.nodeId))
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
