import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type {
  AdminNetworkCacheStatus,
  AdminNetworkClusterSummary,
  AdminNetworkInvalidationResult,
  AdminNetworkOverview,
  AdminNetworkPeer,
} from 'shared/types'
import { useP2PService } from '~/composables/services/useP2PService'

export const useAdminNetworkStore = defineStore('adminNetwork', () => {
  const service = useP2PService()

  const peers = ref<AdminNetworkPeer[]>([])
  const caches = ref<AdminNetworkCacheStatus[]>([])
  const cluster = ref<AdminNetworkClusterSummary>({
    total: 0,
    alive: 0,
    stale: 0,
    dead: 0,
    healthy: false,
  })
  const mode = ref<AdminNetworkOverview['mode']>('adapter')
  const generatedAt = ref<number | null>(null)
  const error = ref<string | null>(null)
  const isLoading = ref(false)
  const isRefreshing = ref(false)
  const isInvalidating = ref(false)
  const invalidationSequence = ref(0)
  const lastInvalidatedAt = ref<number | null>(null)
  const pollTimer = ref<ReturnType<typeof setInterval> | null>(null)

  const hasPeers = computed(() => peers.value.length > 0)
  const aliveCount = computed(() => cluster.value.alive)
  const staleCount = computed(() => cluster.value.stale)
  const deadCount = computed(() => cluster.value.dead)
  const clusterSize = computed(() => cluster.value.total)
  const isClusterHealthy = computed(() => cluster.value.healthy)
  const productsCache = computed(() => caches.value.find((item) => item.resource === 'products'))

  function applyOverview(overview: AdminNetworkOverview): void {
    peers.value = overview.peers
    caches.value = overview.caches
    cluster.value = overview.cluster
    generatedAt.value = overview.generatedAt
    mode.value = overview.mode
    invalidationSequence.value = overview.invalidation.sequence
    lastInvalidatedAt.value = overview.invalidation.lastInvalidatedAt ?? null
  }

  async function refreshCluster(options?: { silent?: boolean }): Promise<void> {
    const showForegroundLoading = !options?.silent

    if (showForegroundLoading) {
      if (generatedAt.value === null) {
        isLoading.value = true
      } else {
        isRefreshing.value = true
      }
    }

    try {
      const overview = await service.refreshOverview()
      applyOverview(overview)
      error.value = null
    } catch {
      error.value = 'Unable to load the cluster control plane.'
    } finally {
      isLoading.value = false
      isRefreshing.value = false
    }
  }

  async function invalidateGlobalCache(): Promise<AdminNetworkInvalidationResult> {
    isInvalidating.value = true

    try {
      const result = await service.invalidateGlobalCache()
      invalidationSequence.value = result.invalidation.sequence
      lastInvalidatedAt.value = result.invalidation.lastInvalidatedAt ?? null
      await refreshCluster({ silent: true })
      return result
    } finally {
      isInvalidating.value = false
    }
  }

  function stopPolling(): void {
    if (pollTimer.value) {
      clearInterval(pollTimer.value)
      pollTimer.value = null
    }
  }

  function startPolling(intervalMs = 8000): void {
    stopPolling()
    pollTimer.value = setInterval(() => {
      refreshCluster({ silent: true }).catch(() => {})
    }, intervalMs)
  }

  return {
    peers,
    caches,
    cluster,
    mode,
    generatedAt,
    error,
    isLoading,
    isRefreshing,
    isInvalidating,
    invalidationSequence,
    lastInvalidatedAt,
    hasPeers,
    aliveCount,
    staleCount,
    deadCount,
    clusterSize,
    isClusterHealthy,
    productsCache,
    refreshCluster,
    invalidateGlobalCache,
    startPolling,
    stopPolling,
  }
})
