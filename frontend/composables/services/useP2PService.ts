// AGENT 4 - useP2PService.ts
import { computed, ref } from 'vue'
import type {
  AdminNetworkCacheStatus,
  AdminNetworkInvalidationResult,
  AdminNetworkOverview,
  AdminNetworkPeer,
} from 'shared/types'

export const useP2PService = () => {
  const peers = ref<AdminNetworkPeer[]>([])
  const caches = ref<AdminNetworkCacheStatus[]>([])
  const generatedAt = ref<number | null>(null)
  const mode = ref<AdminNetworkOverview['mode']>('adapter')

  const clusterSize = computed(() => peers.value.length)
  const isClusterHealthy = computed(() => peers.value.every((peer) => peer.status === 'alive'))

  async function refreshOverview(): Promise<AdminNetworkOverview> {
    const overview = await $fetch<AdminNetworkOverview>('/api/admin/network/overview')
    peers.value = overview.peers
    caches.value = overview.caches
    generatedAt.value = overview.generatedAt
    mode.value = overview.mode
    return overview
  }

  async function refreshPeers(): Promise<AdminNetworkPeer[]> {
    const overview = await refreshOverview()
    return overview.peers
  }

  async function invalidateGlobalCache(): Promise<AdminNetworkInvalidationResult> {
    return $fetch<AdminNetworkInvalidationResult>('/api/admin/network/invalidate', {
      method: 'POST',
    })
  }

  return {
    peers,
    caches,
    generatedAt,
    mode,
    clusterSize,
    isClusterHealthy,
    refreshOverview,
    refreshPeers,
    invalidateGlobalCache,
  }
}
