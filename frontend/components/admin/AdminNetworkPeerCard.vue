<template>
  <article
    class="group relative overflow-hidden rounded-[28px] border border-slate-200/80 bg-white/85 p-5 shadow-[0_18px_50px_-32px_rgba(15,23,42,0.45)] backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_60px_-30px_rgba(15,23,42,0.55)]"
    :class="cardToneClass"
  >
    <div class="absolute inset-x-0 top-0 h-1.5" :class="barToneClass" />

    <div class="mb-5 flex items-start justify-between gap-3">
      <div class="min-w-0">
        <div class="mb-2 flex items-center gap-2">
          <span
            class="inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em]"
            :class="pillToneClass"
          >
            {{ statusLabel }}
          </span>
          <span
            v-if="peer.isSelf"
            class="inline-flex items-center rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan-700"
          >
            This Node
          </span>
        </div>

        <h3 class="truncate font-[Manrope] text-lg font-semibold tracking-[-0.02em] text-slate-950" :title="peer.nodeId">
          {{ shortenMiddle(peer.nodeId, 10, 8) }}
        </h3>
        <p class="mt-1 text-sm text-slate-500">
          {{ peer.ip }}:{{ peer.port }}
        </p>
      </div>

      <div
        class="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/70 bg-slate-950/[0.04] text-slate-700 shadow-inner"
      >
        <KioskIcon :name="peer.isSelf ? 'shield' : 'lan'" size="md" tone="steel" :filled="true" />
      </div>
    </div>

    <dl class="grid grid-cols-2 gap-3 text-sm">
      <div class="rounded-2xl border border-slate-200/70 bg-slate-50/80 p-3">
        <dt class="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">Uptime</dt>
        <dd class="mt-1 font-medium text-slate-900">{{ formatDuration(peer.uptimeSeconds) }}</dd>
        <p class="mt-1 text-[11px] text-slate-500">{{ uptimeSourceLabel }}</p>
      </div>

      <div class="rounded-2xl border border-slate-200/70 bg-slate-50/80 p-3">
        <dt class="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">Last Seen</dt>
        <dd class="mt-1 font-medium text-slate-900">{{ formatRelativeTime(peer.lastSeen) }}</dd>
        <p class="mt-1 text-[11px] text-slate-500">{{ formatTimestamp(peer.lastSeen) }}</p>
      </div>

      <div class="rounded-2xl border border-slate-200/70 bg-slate-50/80 p-3">
        <dt class="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">HTTP</dt>
        <dd class="mt-1 font-medium text-slate-900">:{{ peer.port }}</dd>
        <p class="mt-1 text-[11px] text-slate-500">Serving data routes</p>
      </div>

      <div class="rounded-2xl border border-slate-200/70 bg-slate-50/80 p-3">
        <dt class="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">Socket.IO</dt>
        <dd class="mt-1 font-medium text-slate-900">:{{ peer.p2pPort }}</dd>
        <p class="mt-1 text-[11px] text-slate-500">Mesh signaling plane</p>
      </div>
    </dl>

    <div class="mt-5 flex items-center justify-between gap-3 border-t border-slate-200/80 pt-4">
      <div class="min-w-0">
        <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">Version</p>
        <p class="truncate text-sm font-medium text-slate-700" :title="peer.version">
          {{ peer.version || 'Unknown' }}
        </p>
      </div>
      <div class="flex items-center gap-2 text-[11px] text-slate-500">
        <span class="inline-block h-2.5 w-2.5 rounded-full" :class="dotToneClass" />
        <span>{{ peer.isAlive ? 'Reachable' : 'Attention needed' }}</span>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { AdminNetworkPeer } from 'shared/types'
import {
  formatDuration,
  formatRelativeTime,
  formatTimestamp,
  getPeerStatusLabel,
  getUptimeSourceLabel,
  shortenMiddle,
} from '~/utils/adminNetworkFormat'

const props = defineProps<{
  peer: AdminNetworkPeer
}>()

const statusLabel = computed(() => getPeerStatusLabel(props.peer.status))
const uptimeSourceLabel = computed(() => getUptimeSourceLabel(props.peer.uptimeSource))

const cardToneClass = computed(() => {
  if (props.peer.status === 'alive') return 'ring-1 ring-emerald-100/80'
  if (props.peer.status === 'stale') return 'ring-1 ring-amber-100/90'
  return 'ring-1 ring-rose-100/90'
})

const barToneClass = computed(() => {
  if (props.peer.status === 'alive') return 'bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400'
  if (props.peer.status === 'stale') return 'bg-gradient-to-r from-amber-400 via-orange-400 to-yellow-400'
  return 'bg-gradient-to-r from-rose-400 via-red-400 to-fuchsia-400'
})

const pillToneClass = computed(() => {
  if (props.peer.status === 'alive') return 'border-emerald-200 bg-emerald-50 text-emerald-700'
  if (props.peer.status === 'stale') return 'border-amber-200 bg-amber-50 text-amber-700'
  return 'border-rose-200 bg-rose-50 text-rose-700'
})

const dotToneClass = computed(() => {
  if (props.peer.status === 'alive') return 'bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.14)]'
  if (props.peer.status === 'stale') return 'bg-amber-500 shadow-[0_0_0_4px_rgba(245,158,11,0.14)]'
  return 'bg-rose-500 shadow-[0_0_0_4px_rgba(244,63,94,0.14)]'
})
</script>
