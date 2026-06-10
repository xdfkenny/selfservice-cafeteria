export type AdminNetworkPeerStatus = 'alive' | 'stale' | 'dead'
export type AdminNetworkUptimeSource = 'reported' | 'observed' | 'unknown'
export type AdminNetworkCacheFreshness = 'fresh' | 'aging' | 'expired' | 'missing'
export type AdminNetworkCacheResource = 'products' | 'announcements'

export interface AdminNetworkPeer {
  nodeId: string
  ip: string
  port: number
  p2pPort: number
  version: string
  isAlive: boolean
  status: AdminNetworkPeerStatus
  healthScore?: number
  healthHealthy?: boolean
  successfulRequests?: number
  failedRequests?: number
  consecutiveFailures?: number
  lastFailureAt?: number
  lastSeen: number
  observedAt?: number
  uptimeSeconds?: number
  uptimeSource: AdminNetworkUptimeSource
  isSelf: boolean
}

export interface AdminNetworkCacheStatus {
  resource: AdminNetworkCacheResource
  label: string
  versionHash?: string
  fetchedAt?: number
  ttl: number
  ageSeconds?: number
  expiresAt?: number
  freshness: AdminNetworkCacheFreshness
  itemCount?: number
  source: 'disk' | 'missing'
}

export interface AdminNetworkClusterSummary {
  total: number
  alive: number
  stale: number
  dead: number
  healthy: boolean
}

export interface AdminNetworkInvalidationState {
  lastInvalidatedAt?: number
  sequence: number
}

export interface AdminNetworkOverview {
  generatedAt: number
  cluster: AdminNetworkClusterSummary
  peers: AdminNetworkPeer[]
  caches: AdminNetworkCacheStatus[]
  invalidation: AdminNetworkInvalidationState
  mode: 'adapter'
}

export interface AdminNetworkInvalidationResult {
  ok: boolean
  generatedAt: number
  resources: AdminNetworkCacheResource[]
  broadcasted: boolean
  invalidation: AdminNetworkInvalidationState
}
