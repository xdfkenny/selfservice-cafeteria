<template>
  <div class="dashboard">
    <!-- ── Metric Cards ─────────────────────────────────────────────── -->
    <section class="metric-grid">
      <article class="metric-card">
        <div class="metric-card__icon metric-card__icon--teal">
          <KioskIcon name="badge" size="lg" tone="lime" :filled="true" />
        </div>
        <div class="metric-card__body">
          <span class="metric-card__label">{{ t('admin.dashboard.enrolled') }}</span>
          <strong class="metric-card__value">
            {{ stats.arcfaceCount }}
            <small class="metric-card__slash">/ {{ stats.totalEnrolled }}</small>
          </strong>
          <div class="metric-card__bar">
            <div
              class="metric-card__fill"
              :style="{ transform: 'scaleX(' + (enrollmentPct / 100) + ')' }"
            />
          </div>
        </div>
      </article>

      <article class="metric-card">
        <div class="metric-card__icon metric-card__icon--gold">
          <KioskIcon name="payments" size="lg" tone="accent" :filled="true" />
        </div>
        <div class="metric-card__body">
          <span class="metric-card__label">{{ t('admin.dashboard.todayRevenue') }}</span>
          <strong class="metric-card__value">{{ formatCurrency(stats.totalRevenueToday) }}</strong>
          <span class="metric-card__sub">{{ stats.totalTransactionsToday }} {{ t('admin.dashboard.transactions') }}</span>
        </div>
      </article>

      <article class="metric-card">
        <div class="metric-card__icon metric-card__icon--green">
          <KioskIcon name="security" size="lg" tone="success" :filled="true" />
        </div>
        <div class="metric-card__body">
          <span class="metric-card__label">{{ t('admin.dashboard.farRate') }}</span>
          <strong class="metric-card__value">{{ farDisplay }}</strong>
          <span class="metric-card__sub">Avg score: {{ (stats.avgSimilarity * 100).toFixed(0) }}%</span>
        </div>
      </article>

      <article class="metric-card">
        <div class="metric-card__icon metric-card__icon--slate">
          <KioskIcon name="podcasts" size="lg" tone="steel" :filled="true" />
        </div>
        <div class="metric-card__body">
          <span class="metric-card__label">{{ t('admin.dashboard.kiosks') }}</span>
          <strong class="metric-card__value">{{ stats.kiosksOnline }}
            <small class="metric-card__slash">/ {{ stats.kiosksTotal }}</small>
          </strong>
          <span class="metric-card__status-dot" />
          <span class="metric-card__sub">{{ t('admin.dashboard.online') }}</span>
        </div>
      </article>
    </section>

    <!-- ── Live Logs + Charts ───────────────────────────────────────── -->
    <section class="dashboard-panels">
      <!-- left: live scan logs -->
      <article class="panel-card panel-card--logs">
        <header class="panel-card__head">
          <KioskIcon name="dvr" size="md" tone="steel" :filled="true" />
          <h3>{{ t('admin.dashboard.liveLogs') }}</h3>
          <span class="panel-card__live-dot" />
        </header>
        <div class="log-feed">
          <TransitionGroup name="log">
            <div
              v-for="(log, idx) in stats.logs"
              :key="idx"
              class="log-entry"
              :class="`log-entry--${log.type}`"
            >
              <span class="log-entry__time">{{ log.time }}</span>
              <span class="log-entry__icon">
                <KioskIcon
                  v-if="log.type === 'success'"
                  name="check_circle"
                  size="xs"
                  tone="success"
                  :filled="true"
                />
                <KioskIcon
                  v-else
                  name="block"
                  size="xs"
                  tone="danger"
                  :filled="true"
                />
              </span>
              <span class="log-entry__name">{{ log.name }}</span>
              <span class="log-entry__score">{{ (log.similarity * 100).toFixed(0) }}%</span>
              <span v-if="log.type === 'success'" class="log-entry__amount">{{ formatCurrency(log.amount ?? 0) }}</span>
              <span v-else class="log-entry__amount log-entry__amount--reject">{{ t('admin.dashboard.rejected') }}</span>
            </div>
          </TransitionGroup>
        </div>
      </article>

      <!-- right top: hourly volume chart -->
      <article class="panel-card panel-card--chart">
        <header class="panel-card__head">
          <KioskIcon name="trending_up" size="md" tone="accent" :filled="true" />
          <h3>{{ t('admin.dashboard.hourlyVolume') }}</h3>
        </header>
        <div class="bar-chart">
          <div
            v-for="bar in stats.charts.hourlyVolume"
            :key="bar.hour"
            class="bar-column"
            :title="`${bar.transactions} tx / ${formatCurrency(bar.revenue)}`"
          >
            <div
              class="bar-column__fill"
              :style="{ transform: 'scaleY(' + (maxBarHeight > 0 ? bar.transactions / maxBarHeight : 0) + ')' }"
            />
            <span class="bar-column__label">{{ bar.hour.slice(0, 2) }}</span>
          </div>
        </div>
      </article>

      <!-- right bottom: top products -->
      <article class="panel-card panel-card--products">
        <header class="panel-card__head">
          <KioskIcon name="restaurant" size="md" tone="danger" :filled="true" />
          <h3>{{ t('admin.dashboard.topProducts') }}</h3>
        </header>
        <div class="product-list">
          <div
            v-for="(product, idx) in stats.charts.topProducts"
            :key="product.name"
            class="product-row"
          >
            <span class="product-row__rank">{{ idx + 1 }}</span>
            <span class="product-row__name">{{ product.name }}</span>
            <span class="product-row__count">{{ product.count }}x</span>
            <span class="product-row__revenue">{{ formatCurrency(product.revenue) }}</span>
          </div>
        </div>
      </article>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { formatCurrency } from '~/utils/formatCurrency'
import { definePageMeta, useI18n } from '#imports'

definePageMeta({ layout: 'admin', ssr: false, middleware: 'admin-auth' })

const { t } = useI18n()

const stats = ref({
  totalEnrolled: 0,
  arcfaceCount: 0,
  pendingMigrationCount: 0,
  totalTransactionsToday: 0,
  totalRevenueToday: 0,
  avgSimilarity: 0,
  farEstimate: 0,
  kiosksOnline: 0,
  kiosksTotal: 0,
  logs: [] as Array<{
    time: string
    name: string
    type: 'success' | 'reject'
    similarity: number
    amount: number | null
  }>,
  charts: {
    hourlyVolume: [] as Array<{ hour: string; transactions: number; revenue: number }>,
    topProducts: [] as Array<{ name: string; count: number; revenue: number }>,
  },
})

const enrollmentPct = computed(() => {
  if (stats.value.totalEnrolled === 0) return 0
  return Math.round((stats.value.arcfaceCount / stats.value.totalEnrolled) * 100)
})

const farDisplay = computed(() => {
  if (stats.value.farEstimate < 0.0001) return '< 0.01%'
  return `${(stats.value.farEstimate * 100).toFixed(2)}%`
})

const maxBarHeight = computed(() => {
  if (stats.value.charts.hourlyVolume.length === 0) return 0
  return Math.max(...stats.value.charts.hourlyVolume.map(b => b.transactions), 1)
})

const pollTimer = ref<ReturnType<typeof setInterval> | null>(null)

async function refreshDashboard() {
  try {
    const data = await $fetch<typeof stats.value>('/api/admin/dashboard')
    stats.value = data
  } catch {
    // use default empty data
  }
}

onMounted(async () => {
  await refreshDashboard()
  pollTimer.value = setInterval(refreshDashboard, 5000)
  document.addEventListener('visibilitychange', onVisibilityChange)
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVisibilityChange)
  if (pollTimer.value) clearInterval(pollTimer.value)
})

function onVisibilityChange() {
  if (document.hidden) {
    if (pollTimer.value) clearInterval(pollTimer.value)
  } else {
    refreshDashboard()
    pollTimer.value = setInterval(refreshDashboard, 5000)
  }
}
</script>

<style scoped>
.dashboard {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

/* ── Metric cards grid ──────────────────────────────────────────────── */
.metric-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.metric-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 24px;
  background: rgba(255, 251, 244, 0.95);
  box-shadow: 0 4px 12px rgba(24, 23, 19, 0.04);
}

.metric-card__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 58px;
  height: 58px;
  border-radius: 18px;
  flex-shrink: 0;
}

.metric-card__icon--teal {
  background: rgba(20, 110, 104, 0.12);
}

.metric-card__icon--gold {
  background: rgba(229, 157, 79, 0.14);
}

.metric-card__icon--green {
  background: rgba(45, 159, 99, 0.12);
}

.metric-card__icon--slate {
  background: rgba(96, 115, 124, 0.12);
}

.metric-card__body {
  min-width: 0;
}

.metric-card__label {
  display: block;
  color: var(--kiosk-text-muted);
  font-size: 0.72rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.metric-card__value {
  display: block;
  margin-top: 4px;
  font-family: var(--kiosk-display-font);
  font-size: 2rem;
  line-height: 0.92;
  color: var(--kiosk-text);
}

.metric-card__slash {
  font-family: var(--kiosk-ui-font);
  font-size: 1rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

.metric-card__bar {
  width: 100%;
  height: 4px;
  margin-top: 8px;
  border-radius: 2px;
  background: rgba(209, 197, 180, 0.4);
  overflow: hidden;
}

.metric-card__fill {
  height: 100%;
  border-radius: 2px;
  background: var(--kiosk-panel);
  transform-origin: left;
  transition: transform 0.4s var(--ease-out-expo);
}

.metric-card__sub {
  margin-top: 4px;
  font-size: 0.74rem;
  font-weight: 800;
  color: var(--kiosk-text-muted);
}

.metric-card__status-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: 6px;
  border-radius: 50%;
  background: var(--kiosk-success);
  vertical-align: middle;
  animation: pulse-dot 2s infinite;
}

@keyframes pulse-dot {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

/* ── Panels grid ────────────────────────────────────────────────────── */
.dashboard-panels {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: auto auto;
  gap: 16px;
  flex: 1;
  min-height: 0;
}

.panel-card {
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 24px;
  background: rgba(255, 251, 244, 0.95);
  box-shadow: 0 4px 12px rgba(24, 23, 19, 0.04);
  padding: 18px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.panel-card--logs {
  grid-row: 1 / 3;
}

.panel-card__head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
  flex-shrink: 0;
}

.panel-card__head h3 {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.1rem;
  text-transform: uppercase;
  color: var(--kiosk-text);
}

.panel-card__live-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--kiosk-danger);
  animation: pulse-dot 1.5s infinite;
  margin-left: auto;
}

/* ── Log feed ───────────────────────────────────────────────────────── */
.log-feed {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.log-entry {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 12px;
  font-size: 0.82rem;
  font-weight: 700;
  transition: background 0.2s;
}

.log-entry--success {
  color: var(--kiosk-text);
}

.log-entry--reject {
  color: var(--kiosk-steel);
  background: rgba(216, 85, 64, 0.05);
}

.log-entry__time {
  color: var(--kiosk-text-subtle);
  font-variant-numeric: tabular-nums;
  min-width: 58px;
  flex-shrink: 0;
}

.log-entry__icon {
  display: flex;
  flex-shrink: 0;
}

.log-entry__name {
  min-width: 120px;
  flex-shrink: 0;
}

.log-entry__score {
  margin-left: auto;
  color: var(--kiosk-text-muted);
  font-variant-numeric: tabular-nums;
}

.log-entry__amount {
  min-width: 72px;
  text-align: right;
  font-family: var(--kiosk-display-font);
  font-size: 0.88rem;
  color: var(--kiosk-accent);
}

.log-entry__amount--reject {
  color: var(--kiosk-text-subtle);
  font-family: var(--kiosk-ui-font);
  font-size: 0.7rem;
  text-transform: uppercase;
}

/* ── Bar chart ──────────────────────────────────────────────────────── */
.bar-chart {
  flex: 1;
  display: flex;
  align-items: flex-end;
  gap: 6px;
  padding-top: 8px;
  min-height: 120px;
}

.bar-column {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  height: 100%;
  justify-content: flex-end;
}

.bar-column__fill {
  width: 100%;
  max-width: 32px;
  height: 100%;
  min-height: 4px;
  border-radius: 6px 6px 4px 4px;
  background: linear-gradient(180deg, var(--kiosk-panel) 0%, rgba(20, 110, 104, 0.5) 100%);
  transform-origin: bottom;
  transition: transform 0.4s var(--ease-out-expo);
}

.bar-column__label {
  font-size: 0.6rem;
  font-weight: 900;
  color: var(--kiosk-text-subtle);
  text-transform: uppercase;
}

/* ── Top products ───────────────────────────────────────────────────── */
.product-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.product-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 10px;
  border-radius: 12px;
  background: rgba(247, 241, 230, 0.5);
  font-size: 0.86rem;
  font-weight: 800;
}

.product-row__rank {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: rgba(20, 110, 104, 0.1);
  color: var(--kiosk-panel);
  font-size: 0.72rem;
  font-weight: 900;
  flex-shrink: 0;
}

.product-row__name {
  flex: 1;
  color: var(--kiosk-text);
}

.product-row__count {
  color: var(--kiosk-text-muted);
  font-variant-numeric: tabular-nums;
}

.product-row__revenue {
  min-width: 72px;
  text-align: right;
  font-family: var(--kiosk-display-font);
  font-size: 0.96rem;
  color: var(--kiosk-accent);
}

/* ── Transitions ────────────────────────────────────────────────────── */
.log-enter-active {
  transition: all 0.3s ease;
}

.log-enter-from {
  opacity: 0;
  transform: translateX(-12px);
}

/* ── Responsive ─────────────────────────────────────────────────────── */
</style>

<style>
html.layout-stack .metric-grid,
html.viewport-phone .metric-grid {
  grid-template-columns: repeat(2, 1fr);
}

html.layout-stack .dashboard-panels,
html.viewport-phone .dashboard-panels {
  grid-template-columns: 1fr;
  grid-template-rows: auto;
}

html.layout-stack .panel-card--logs,
html.viewport-phone .panel-card--logs {
  grid-row: auto;
}

html.viewport-compact .metric-grid {
  grid-template-columns: 1fr;
}
</style>
