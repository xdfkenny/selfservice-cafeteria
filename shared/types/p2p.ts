export interface PeerInfo {
  nodeId: string
  ip: string
  port: number
  p2pPort: number
  lastSeen: number
  version: string
  isAlive: boolean
}

export interface P2PCacheEntry<T = unknown> {
  data: T
  versionHash: string
  fetchedAt: number
  ttl: number
}

export interface P2PMessage {
  type: 'heartbeat' | 'cache:need' | 'cache:ready' | 'cache:invalidated' | 'peer:leave'
  resource?: string
  requestId?: string
  nodeId?: string
  versionHash?: string
  timestamp: number
}

export interface P2PServiceConfig {
  nodeId: string
  p2pPort: number
  httpPort: number
  sharedSecret: string
  dataDir: string
}
