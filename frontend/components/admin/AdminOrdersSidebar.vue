<template>
  <aside class="orders-sidebar kiosk-split-side">
    <div class="orders-sidebar__panel kiosk-sticky-panel">
      <div class="orders-sidebar__header">
        <div>
          <el-tag type="success">{{ t('admin.storage.persisted') }}</el-tag>
          <h2>{{ t('admin.orders.totalOrders', { count: orders.length }) }}</h2>
        </div>
        <KioskIcon name="receipt_long" size="lg" tone="steel" :filled="true" />
      </div>

      <div class="orders-sidebar__stats">
        <div class="stat-chip stat-chip--ready">
          <span>{{ readyCount }}</span>
          <small>{{ t('admin.orders.ready') }}</small>
        </div>
        <div class="stat-chip stat-chip--pending">
          <span>{{ preparingCount }}</span>
          <small>{{ t('admin.orders.preparing') }}</small>
        </div>
        <div class="stat-chip stat-chip--empty">
          <span>{{ pendingCount }}</span>
          <small>{{ t('admin.orders.pending') }}</small>
        </div>
      </div>

      <div class="orders-sidebar__actions">
        <KioskButton
          variant="ghost"
          size="large"
          icon="refresh"
          block
          :loading="refreshing"
          @click="emit('refresh')"
        >
          {{ t('common.refresh') }}
        </KioskButton>
      </div>

      <h4 class="orders-sidebar__subtitle">{{ t('admin.orders.recentOrders') }}</h4>
      <el-empty v-if="orders.length === 0" :description="t('admin.orders.empty')" :image-size="80" />
      <TransitionGroup v-else name="list" tag="div" class="orders-sidebar__scroll kiosk-scroll-panel">
        <article
          v-for="order in orders"
          :key="order.id"
          class="order-card"
          :class="{ 'order-card--updating': updatingOrderIds.has(order.id) }"
        >
          <div class="order-card__meta">
            <strong>#{{ order.orderNumber }} &middot; {{ order.userName }}</strong>
            <span>{{ order.items }} {{ t('admin.orders.items') }} &middot; {{ formatCurrency(order.total) }}</span>
            <AdminOrderStatusTag :status="order.status" size="small" />
          </div>
        </article>
      </TransitionGroup>
    </div>
  </aside>
</template>

<script setup lang="ts">
import type { AdminOrder } from '~/server/utils/mockAdminData'
import { formatCurrency } from '~/utils/formatCurrency'
import { useI18n } from '#imports'

defineProps<{
  orders: AdminOrder[]
  readyCount: number
  preparingCount: number
  pendingCount: number
  refreshing: boolean
  updatingOrderIds: Set<string>
}>()

const emit = defineEmits<{
  refresh: []
}>()

const { t } = useI18n()
</script>

<style scoped>
.orders-sidebar__panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-height: calc(100dvh - var(--kiosk-safe-top) - var(--kiosk-safe-bottom) - 140px);
  padding: 18px;
  overflow: hidden;
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 24px;
  background: rgba(255, 251, 244, 0.95);
  box-shadow: var(--kiosk-shadow-soft);
}

.orders-sidebar__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.orders-sidebar__header h2 {
  margin: 10px 0 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.5rem;
  line-height: 0.92;
  text-transform: uppercase;
}

.orders-sidebar__stats {
  display: flex;
  gap: 8px;
}

.stat-chip {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 10px 6px;
  border-radius: 16px;
  background: rgba(247, 241, 230, 0.8);
  font-family: var(--kiosk-display-font);
  font-size: 1.2rem;
  line-height: 1;
}

.stat-chip small {
  font-family: var(--kiosk-ui-font);
  font-size: 0.62rem;
  font-weight: 800;
  text-transform: uppercase;
  opacity: 0.6;
}

.stat-chip--ready {
  color: var(--kiosk-success);
}

.stat-chip--pending {
  color: var(--kiosk-warning);
}

.stat-chip--empty {
  color: var(--kiosk-steel);
}

.orders-sidebar__actions {
  display: flex;
  gap: 8px;
}

.orders-sidebar__subtitle {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: 0.92rem;
  text-transform: uppercase;
  opacity: 0.5;
}

.orders-sidebar__scroll {
  display: flex;
  min-height: 0;
  flex-direction: column;
  gap: 8px;
  overflow-y: auto;
}

.order-card {
  padding: 10px;
  border: 1px solid rgba(209, 197, 180, 0.72);
  border-radius: 18px;
  background: rgba(255, 253, 248, 0.86);
  transition: opacity 0.2s var(--ease-spring), transform 0.2s var(--ease-spring);
}

.order-card--updating {
  opacity: 0.64;
  transform: translateX(2px);
}

.order-card__meta strong,
.order-card__meta span {
  display: block;
}

.order-card__meta strong {
  color: var(--kiosk-text);
  font-size: 0.86rem;
  font-weight: 900;
}

.order-card__meta span {
  margin: 3px 0 5px;
  color: var(--kiosk-text-muted);
  font-size: 0.7rem;
  font-weight: 800;
}

.order-card__meta :deep(.el-tag) {
  height: 20px;
  padding: 0 6px;
  font-size: 0.6rem;
}

.list-enter-active,
.list-leave-active {
  transition: all var(--duration-normal) var(--ease-out-expo);
}

.list-enter-from,
.list-leave-to {
  opacity: 0;
  transform: translateX(-16px);
}
</style>
