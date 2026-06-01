<template>
  <div class="orders-admin">
    <main class="orders-workspace kiosk-split-layout kiosk-split-layout--side-last">
      <section class="orders-main kiosk-split-main">
        <div class="orders-toolbar">
          <el-select v-model="statusFilter" size="large" clearable :placeholder="t('admin.orders.status')" style="width: 160px">
            <el-option :label="t('admin.orders.pending')" value="pending" />
            <el-option :label="t('admin.orders.preparing')" value="preparing" />
            <el-option :label="t('admin.orders.ready')" value="ready" />
            <el-option :label="t('admin.orders.pickedUp')" value="picked-up" />
            <el-option :label="t('admin.orders.cancelled')" value="cancelled" />
          </el-select>
        </div>

        <el-table
          ref="tableRef"
          :data="filteredOrders"
          style="width: 100%"
          height="100%"
        >
          <el-table-column prop="orderNumber" :label="t('admin.orders.orderNumber')" width="100" />
          <el-table-column prop="userName" :label="t('admin.orders.userName')" min-width="160" />
          <el-table-column prop="items" :label="t('admin.orders.items')" width="80" />
          <el-table-column :label="t('admin.orders.total')" width="100">
            <template #default="{ row }">
              {{ formatCurrency(row.total) }}
            </template>
          </el-table-column>
          <el-table-column :label="t('admin.orders.status')" width="140">
            <template #default="{ row }">
              <el-tag :type="statusTagType(row.status)" :effect="statusTagEffect(row.status)" size="large">
                {{ statusLabel(row.status) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="paymentMethod" :label="t('admin.orders.paymentMethod')" width="120" />
          <el-table-column :label="t('admin.orders.date')" width="170">
            <template #default="{ row }">
              {{ formatDate(row.createdAt) }}
            </template>
          </el-table-column>
          <el-table-column :label="t('admin.orders.actions')" width="180" fixed="right">
            <template #default="{ row }">
              <el-select
                :model-value="row.status"
                size="small"
                style="width: 130px"
                @change="(val: string) => updateStatus(row, val)"
              >
                <el-option :label="t('admin.orders.pending')" value="pending" />
                <el-option :label="t('admin.orders.preparing')" value="preparing" />
                <el-option :label="t('admin.orders.ready')" value="ready" />
                <el-option :label="t('admin.orders.pickedUp')" value="picked-up" />
                <el-option :label="t('admin.orders.cancelled')" value="cancelled" />
              </el-select>
            </template>
          </el-table-column>
        </el-table>
      </section>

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
            <KioskButton variant="ghost" size="large" icon="refresh" block :loading="loading" @click="loadOrders(true)">
              {{ t('common.refresh') }}
            </KioskButton>
          </div>
          <h4 class="orders-sidebar__subtitle">{{ t('admin.orders.recentOrders') }}</h4>
          <el-empty v-if="orders.length === 0" :description="t('admin.orders.empty')" :image-size="80" />
          <TransitionGroup v-else name="list" tag="div" class="orders-sidebar__scroll kiosk-scroll-panel">
            <article v-for="order in orders" :key="order.id" class="order-card">
              <div class="order-card__meta">
                <strong>#{{ order.orderNumber }} &middot; {{ order.userName }}</strong>
                <span>{{ order.items }} {{ t('admin.orders.items') }} &middot; {{ formatCurrency(order.total) }}</span>
                <el-tag :type="statusTagType(order.status)" :effect="statusTagEffect(order.status)" size="small">
                  {{ statusLabel(order.status) }}
                </el-tag>
              </div>
            </article>
          </TransitionGroup>
        </div>
      </aside>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useKioskToast } from '~/composables/useKioskToast'
import { formatCurrency } from '~/utils/formatCurrency'
import { definePageMeta, useI18n } from '#imports'
import type { AdminOrder } from '~/server/utils/mockAdminData'

definePageMeta({ layout: 'admin', ssr: false, middleware: 'admin-auth' })

const { t } = useI18n()
const toast = useKioskToast()

const tableRef = ref<any>(null)
const orders = ref<AdminOrder[]>([])
const loading = ref(false)
const statusFilter = ref('')

const filteredOrders = computed(() => {
  if (!statusFilter.value) return orders.value
  return orders.value.filter(o => o.status === statusFilter.value)
})

const readyCount = computed(() => orders.value.filter(o => o.status === 'ready').length)
const preparingCount = computed(() => orders.value.filter(o => o.status === 'preparing').length)
const pendingCount = computed(() => orders.value.filter(o => o.status === 'pending').length)

const statusMap: Record<string, string> = {
  pending: 'warning',
  preparing: 'info',
  ready: 'success',
  'picked-up': 'success',
  cancelled: 'danger',
}

function statusTagType(status: string): 'success' | 'warning' | 'info' | 'danger' {
  return (statusMap[status] as any) || 'info'
}

function statusTagEffect(status: string): 'dark' | 'plain' {
  return status === 'cancelled' ? 'plain' : 'dark'
}

function statusLabel(status: string): string {
  const key: Record<string, string> = {
    pending: 'admin.orders.pending',
    preparing: 'admin.orders.preparing',
    ready: 'admin.orders.ready',
    'picked-up': 'admin.orders.pickedUp',
    cancelled: 'admin.orders.cancelled',
  }
  return t(key[status] || status)
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString('es-VE', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

onMounted(() => loadOrders())

async function loadOrders(notify = false) {
  loading.value = true
  try {
    const params: Record<string, string> = {}
    if (statusFilter.value) params.status = statusFilter.value
    const result = await $fetch<{ orders: AdminOrder[] }>('/api/admin/orders', { params })
    orders.value = result.orders
    if (notify) toast.showSuccess(t('common.refreshed'))
  } finally {
    loading.value = false
  }
}

async function updateStatus(order: AdminOrder, newStatus: string) {
  try {
    await $fetch(`/api/admin/orders/${order.id}`, {
      method: 'PUT',
      body: { status: newStatus },
    })
    toast.showSuccess(`${t('admin.orders.status')}: ${statusLabel(newStatus)}`)
    await loadOrders()
  } catch {
    toast.showError(t('common.error'))
  }
}
</script>

<style scoped>
.orders-admin {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.orders-workspace {
  flex: 1;
  min-height: 0;
}

.orders-main {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
}

.orders-toolbar {
  display: flex;
  gap: 12px;
}

.orders-main :deep(.el-table) {
  --el-table-border-color: rgba(209, 197, 180, 0.6);
  --el-table-header-bg-color: rgba(247, 241, 230, 0.7);
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 24px;
  overflow: hidden;
}

.orders-sidebar__panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-height: calc(100dvh - var(--kiosk-safe-top) - var(--kiosk-safe-bottom) - 140px);
  padding: 18px;
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 24px;
  background: rgba(255, 251, 244, 0.95);
  box-shadow: var(--kiosk-shadow-soft);
  overflow: hidden;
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
  flex: 1;
  display: flex;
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
  flex-direction: column;
  gap: 8px;
  min-height: 0;
  overflow-y: auto;
}

.order-card {
  padding: 10px;
  border: 1px solid rgba(209, 197, 180, 0.72);
  border-radius: 18px;
  background: rgba(255, 253, 248, 0.86);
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
  color: var(--kiosk-text-muted);
  font-size: 0.7rem;
  font-weight: 800;
  margin: 3px 0 5px;
}

.order-card__meta :deep(.el-tag) {
  font-size: 0.6rem;
  height: 20px;
  padding: 0 6px;
}

.list-enter-active,
.list-leave-active {
  transition: all 0.3s ease;
}

.list-enter-from,
.list-leave-to {
  opacity: 0;
  transform: translateX(-16px);
}
</style>
