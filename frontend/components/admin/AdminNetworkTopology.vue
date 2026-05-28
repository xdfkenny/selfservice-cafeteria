<template>
  <section class="rounded-[32px] border border-slate-200/80 bg-white/80 p-6 shadow-[0_30px_80px_-40px_rgba(15,23,42,0.38)] backdrop-blur-xl">
    <div class="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
      <div class="max-w-3xl">
        <div class="mb-3 flex flex-wrap items-center gap-2">
          <span class="inline-flex items-center rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan-700">
            Control Plane
          </span>
          <span class="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            {{ modeLabel }}
          </span>
          <span
            v-if="isRefreshing"
            class="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700"
          >
            <span class="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            Refreshing
          </span>
        </div>

        <h2 class="font-[Manrope] text-[clamp(1.8rem,2.4vw,2.6rem)] font-semibold tracking-[-0.04em] text-slate-950">
          Kiosk Mesh Topology
        </h2>
        <p class="mt-3 max-w-2xl text-sm leading-6 text-slate-500">
          Real-time visibility into discovered kiosk nodes, their health, transport ports, and the local node's view of cluster availability.
        </p>
      </div>

      <div class="rounded-[28px] border border-slate-200/80 bg-slate-950 px-5 py-4 text-white shadow-[0_24px_70px_-45px_rgba(15,23,42,0.9)]">
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-300">Last updated</p>
        <p class="mt-2 font-[Manrope] text-2xl font-semibold tracking-[-0.04em]">{{ updatedLabel }}</p>
        <p class="mt-1 text-xs text-slate-400">{{ updatedAtLabel }}</p>
      </div>
    </div>

    <div class="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
      <article
        v-for="stat in stats"
        :key="stat.label"
        class="rounded-[24px] border border-slate-200/80 bg-slate-50/90 p-4"
      >
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">{{ stat.label }}</p>
        <p class="mt-2 font-[Manrope] text-3xl font-semibold tracking-[-0.04em] text-slate-950">{{ stat.value }}</p>
        <p class="mt-1 text-xs text-slate-500">{{ stat.hint }}</p>
      </article>
    </div>

    <div
      v-if="error"
      class="mt-6 rounded-[24px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
    >
      {{ error }}
    </div>

    <div class="mt-6 rounded-[24px] border border-slate-200/80 bg-slate-50/70 px-4 py-3 text-sm text-slate-500">
      Remote uptime is currently observed from this node until the deeper mesh telemetry is finished. The dashboard is ready to accept reported uptime later without a UI rewrite.
    </div>

    <div class="mt-6 grid gap-4 xl:grid-cols-2 2xl:grid-cols-3">
      <AdminNetworkPeerCard
        v-for="peer in peers"
        :key="peer.nodeId"
        :peer="peer"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { AdminNetworkClusterSummary, AdminNetworkOverview, AdminNetworkPeer } from 'shared/types'
import { formatRelativeTime, formatTimestamp } from '~/utils/adminNetworkFormat'
import AdminNetworkPeerCard from '~/components/admin/AdminNetworkPeerCard.vue'

const props = defineProps<{
  peers: AdminNetworkPeer[]
  cluster: AdminNetworkClusterSummary
  generatedAt: number | null
  isRefreshing: boolean
  error: string | null
  mode: AdminNetworkOverview['mode']
}>()

const updatedLabel = computed(() => formatRelativeTime(props.generatedAt || undefined))
const updatedAtLabel = computed(() => formatTimestamp(props.generatedAt || undefined))
const modeLabel = computed(() => props.mode === 'adapter' ? 'Adapter Mode' : props.mode)

const stats = computed(() => [
  {
    label: 'Total Nodes',
    value: props.cluster.total,
    hint: 'Local node included',
  },
  {
    label: 'Alive',
    value: props.cluster.alive,
    hint: 'Responding normally',
  },
  {
    label: 'Degraded',
    value: props.cluster.stale,
    hint: 'Seen, but needs attention',
  },
  {
    label: 'Dead',
    value: props.cluster.dead,
    hint: 'Recently lost or removed',
  },
])
</script>
