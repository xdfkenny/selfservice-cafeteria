<template>
  <div class="min-h-full">
    <div class="relative overflow-hidden rounded-[36px] border border-slate-200/80 bg-[radial-gradient(circle_at_top_left,_rgba(34,197,94,0.14),_transparent_24%),radial-gradient(circle_at_top_right,_rgba(56,189,248,0.14),_transparent_28%),linear-gradient(180deg,rgba(255,255,255,0.96),rgba(248,250,252,0.92))] p-6 shadow-[0_32px_100px_-48px_rgba(15,23,42,0.35)] md:p-8">
      <div class="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300 to-transparent" />

      <header class="mb-8 flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
        <div class="max-w-4xl">
          <div class="mb-3 inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            <span class="h-2 w-2 rounded-full bg-cyan-500 shadow-[0_0_0_4px_rgba(6,182,212,0.14)]" />
            P2P Operations Console
          </div>
          <h1 class="font-[Manrope] text-[clamp(2.25rem,4vw,4rem)] font-semibold tracking-[-0.05em] text-slate-950">
            Cluster Network Dashboard
          </h1>
          <p class="mt-4 max-w-3xl text-sm leading-7 text-slate-500 md:text-[15px]">
            Monitor node discovery, peer health, and cache propagation across the kiosk mesh from a single control surface. This page is running in adapter mode so the UI works now while the deeper P2P transport is still being finished.
          </p>
        </div>

        <div class="grid gap-3 sm:grid-cols-3 xl:min-w-[420px]">
          <article class="rounded-[24px] border border-white/70 bg-white/85 px-4 py-4 shadow-[0_18px_50px_-32px_rgba(15,23,42,0.35)]">
            <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Cluster Nodes</p>
            <p class="mt-2 font-[Manrope] text-3xl font-semibold tracking-[-0.04em] text-slate-950">{{ store.clusterSize }}</p>
            <p class="mt-1 text-xs text-slate-500">Visible from this admin node</p>
          </article>

          <article class="rounded-[24px] border border-white/70 bg-white/85 px-4 py-4 shadow-[0_18px_50px_-32px_rgba(15,23,42,0.35)]">
            <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Healthy Nodes</p>
            <p class="mt-2 font-[Manrope] text-3xl font-semibold tracking-[-0.04em] text-slate-950">{{ store.aliveCount }}</p>
            <p class="mt-1 text-xs text-slate-500">{{ store.isClusterHealthy ? 'Mesh looks stable' : 'Some nodes need attention' }}</p>
          </article>

          <article class="rounded-[24px] border border-white/70 bg-white/85 px-4 py-4 shadow-[0_18px_50px_-32px_rgba(15,23,42,0.35)]">
            <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Cache Drift Risk</p>
            <p class="mt-2 font-[Manrope] text-3xl font-semibold tracking-[-0.04em] text-slate-950">{{ driftRisk }}</p>
            <p class="mt-1 text-xs text-slate-500">Stale + dead nodes combined</p>
          </article>
        </div>
      </header>

      <div
        v-if="store.isLoading"
        class="flex min-h-[420px] items-center justify-center rounded-[32px] border border-slate-200/80 bg-white/70"
      >
        <div class="text-center">
          <div class="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-slate-200 border-t-cyan-500" />
          <p class="mt-4 text-sm font-medium text-slate-600">Loading cluster control plane...</p>
        </div>
      </div>

      <div v-else class="space-y-6">
        <AdminNetworkTopology
          :peers="store.peers"
          :cluster="store.cluster"
          :generated-at="store.generatedAt"
          :is-refreshing="store.isRefreshing"
          :error="store.error"
          :mode="store.mode"
        />

        <AdminNetworkCachePanel
          :caches="store.caches"
          :is-invalidating="store.isInvalidating"
          :last-invalidated-at="store.lastInvalidatedAt"
          @invalidate="confirmInvalidation"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { ElMessageBox } from 'element-plus'
import { definePageMeta } from '#imports'
import { useKioskToast } from '~/composables/useKioskToast'
import AdminNetworkCachePanel from '~/components/admin/AdminNetworkCachePanel.vue'
import AdminNetworkTopology from '~/components/admin/AdminNetworkTopology.vue'
import { useAdminNetworkStore } from '~/stores/adminNetwork.store'

definePageMeta({ layout: 'admin', ssr: false, middleware: 'admin-auth' })

const store = useAdminNetworkStore()
const toast = useKioskToast()

const driftRisk = computed(() => store.deadCount + store.staleCount)

onMounted(async () => {
  await store.refreshCluster()
  store.startPolling()
  document.addEventListener('visibilitychange', onVisibilityChange)
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVisibilityChange)
  store.stopPolling()
})

function onVisibilityChange(): void {
  if (document.hidden) {
    store.stopPolling()
    return
  }

  store.refreshCluster({ silent: true }).catch(() => {})
  store.startPolling()
}

async function confirmInvalidation(): Promise<void> {
  try {
    await ElMessageBox.confirm(
      'This will clear the local cache immediately and emit a best-effort cluster invalidation signal. Continue?',
      'Invalidate Cluster Cache',
      {
        confirmButtonText: 'Invalidate',
        cancelButtonText: 'Cancel',
        type: 'warning',
      },
    )
  } catch {
    return
  }

  try {
    const result = await store.invalidateGlobalCache()
    toast.showSuccess(
      'Cluster cache invalidation queued.',
      result.broadcasted
        ? 'Local cache cleared and invalidation events were emitted.'
        : 'Local cache cleared. Signal broadcasting will activate once the mesh transport is wired.'
    )
  } catch {
    toast.showError('Cluster cache invalidation failed.')
  }
}
</script>
