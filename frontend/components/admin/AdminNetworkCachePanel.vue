<template>
  <section class="rounded-[32px] border border-slate-200/80 bg-white/80 p-6 shadow-[0_30px_80px_-40px_rgba(15,23,42,0.32)] backdrop-blur-xl">
    <div class="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
      <div class="max-w-3xl">
        <div class="mb-3 flex flex-wrap items-center gap-2">
          <span class="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            Cache Control
          </span>
          <span class="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-700">
            Best-effort invalidation
          </span>
        </div>

        <h2 class="font-[Manrope] text-[clamp(1.6rem,2vw,2.2rem)] font-semibold tracking-[-0.04em] text-slate-950">
          Distributed Cache Status
        </h2>
        <p class="mt-3 max-w-2xl text-sm leading-6 text-slate-500">
          Inspect the current catalog cache fingerprint, then trigger a controlled invalidation signal when the cluster needs a fresh pull from origin.
        </p>
      </div>

      <div class="flex flex-col items-stretch gap-3 lg:min-w-[280px]">
        <button
          type="button"
          class="inline-flex items-center justify-center gap-3 rounded-[22px] bg-slate-950 px-5 py-4 text-sm font-semibold text-white shadow-[0_20px_40px_-24px_rgba(15,23,42,0.9)] transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
          :disabled="isInvalidating"
          @click="$emit('invalidate')"
        >
          <KioskIcon name="refresh" size="sm" tone="default" color="currentColor" :filled="true" />
          <span>{{ isInvalidating ? 'Invalidating Cluster Cache...' : 'Trigger Global Invalidation' }}</span>
        </button>

        <div class="rounded-[22px] border border-slate-200/80 bg-slate-50/80 px-4 py-3 text-xs text-slate-500">
          <p class="font-semibold uppercase tracking-[0.18em] text-slate-400">Last invalidation</p>
          <p class="mt-2 text-sm font-medium text-slate-900">{{ lastInvalidatedLabel }}</p>
          <p class="mt-1">{{ lastInvalidatedAtLabel }}</p>
        </div>
      </div>
    </div>

    <div class="mt-6 grid gap-4 xl:grid-cols-2">
      <article
        v-for="cache in caches"
        :key="cache.resource"
        class="overflow-hidden rounded-[28px] border border-slate-200/80 bg-slate-50/75"
      >
        <div class="flex items-start justify-between gap-4 border-b border-slate-200/80 px-5 py-4">
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">{{ cache.resource }}</p>
            <h3 class="mt-2 font-[Manrope] text-xl font-semibold tracking-[-0.03em] text-slate-950">{{ cache.label }}</h3>
          </div>
          <span
            class="inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em]"
            :class="getFreshnessClass(cache.freshness)"
          >
            {{ getCacheFreshnessLabel(cache.freshness) }}
          </span>
        </div>

        <dl class="grid gap-3 px-5 py-5 sm:grid-cols-2">
          <div class="rounded-2xl border border-slate-200/70 bg-white/80 p-3">
            <dt class="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">Version Hash</dt>
            <dd class="mt-1 font-medium text-slate-900" :title="cache.versionHash">
              {{ cache.versionHash ? shortenMiddle(cache.versionHash, 10, 10) : 'Not cached yet' }}
            </dd>
          </div>

          <div class="rounded-2xl border border-slate-200/70 bg-white/80 p-3">
            <dt class="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">Records</dt>
            <dd class="mt-1 font-medium text-slate-900">{{ cache.itemCount ?? 0 }}</dd>
          </div>

          <div class="rounded-2xl border border-slate-200/70 bg-white/80 p-3">
            <dt class="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">Fetched</dt>
            <dd class="mt-1 font-medium text-slate-900">{{ formatRelativeTime(cache.fetchedAt) }}</dd>
            <p class="mt-1 text-[11px] text-slate-500">{{ formatTimestamp(cache.fetchedAt) }}</p>
          </div>

          <div class="rounded-2xl border border-slate-200/70 bg-white/80 p-3">
            <dt class="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">TTL / Age</dt>
            <dd class="mt-1 font-medium text-slate-900">{{ cache.ttl }}s / {{ cache.ageSeconds ?? 0 }}s</dd>
            <p class="mt-1 text-[11px] text-slate-500">
              {{ cache.expiresAt ? `Expires ${formatRelativeTime(cache.expiresAt)}` : 'Waiting for first cache fill' }}
            </p>
          </div>
        </dl>
      </article>
    </div>

    <div class="mt-6 rounded-[24px] border border-cyan-200/80 bg-cyan-50/70 px-4 py-3 text-sm text-cyan-800">
      The button clears the local disk-backed cache immediately and emits a best-effort <code>cache:invalidated</code> signal for future backend wiring.
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { AdminNetworkCacheFreshness, AdminNetworkCacheStatus } from 'shared/types'
import { formatRelativeTime, formatTimestamp, getCacheFreshnessLabel, shortenMiddle } from '~/utils/adminNetworkFormat'

defineEmits<{
  invalidate: []
}>()

const props = defineProps<{
  caches: AdminNetworkCacheStatus[]
  isInvalidating: boolean
  lastInvalidatedAt: number | null
}>()

function getFreshnessClass(freshness: AdminNetworkCacheFreshness): string {
  if (freshness === 'fresh') return 'border-emerald-200 bg-emerald-50 text-emerald-700'
  if (freshness === 'aging') return 'border-amber-200 bg-amber-50 text-amber-700'
  if (freshness === 'expired') return 'border-rose-200 bg-rose-50 text-rose-700'
  return 'border-slate-200 bg-slate-100 text-slate-500'
}

const lastInvalidatedLabel = computed(() => formatRelativeTime(props.lastInvalidatedAt || undefined))
const lastInvalidatedAtLabel = computed(() => formatTimestamp(props.lastInvalidatedAt || undefined))
</script>
