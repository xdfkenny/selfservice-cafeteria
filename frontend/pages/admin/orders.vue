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

          <AdminOrdersLiveStatus
            :label="liveStatusLabel"
            :detail="liveStatusDetail"
            :syncing="backgroundRefreshing"
            :has-error="Boolean(syncError)"
          />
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
              <AdminOrderStatusTag :status="row.status" />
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
                :disabled="isStatusUpdating(row.id)"
                :loading="isStatusUpdating(row.id)"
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

      <AdminOrdersSidebar
        :orders="orders"
        :ready-count="readyCount"
        :preparing-count="preparingCount"
        :pending-count="pendingCount"
        :refreshing="loading || backgroundRefreshing"
        :updating-order-ids="updatingStatusIds"
        @refresh="loadOrders({ notify: true })"
      />
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useKioskToast } from '~/composables/useKioskToast'
import { formatCurrency } from '~/utils/formatCurrency'
import { getAdminOrderStatusLabelKey } from '~/utils/adminOrderStatus'
import { definePageMeta, useI18n } from '#imports'
import type { AdminOrder } from '~/server/utils/mockAdminData'

definePageMeta({ layout: 'admin', ssr: false, middleware: 'admin-auth' })

const { t } = useI18n()
const toast = useKioskToast()

const tableRef = ref<any>(null)
const orders = ref<AdminOrder[]>([])
const loading = ref(false)
const backgroundRefreshing = ref(false)
const syncError = ref('')
const lastSyncedAt = ref<Date | null>(null)
const statusFilter = ref('')
const updatingStatusIds = ref<Set<string>>(new Set())
const pollTimer = ref<ReturnType<typeof setInterval> | null>(null)

const POLL_INTERVAL_MS = 5000

const filteredOrders = computed(() => {
  if (!statusFilter.value) return orders.value
  return orders.value.filter(o => o.status === statusFilter.value)
})

const readyCount = computed(() => orders.value.filter(o => o.status === 'ready').length)
const preparingCount = computed(() => orders.value.filter(o => o.status === 'preparing').length)
const pendingCount = computed(() => orders.value.filter(o => o.status === 'pending').length)

const liveStatusLabel = computed(() => {
  if (syncError.value) return t('admin.orders.liveError')
  if (backgroundRefreshing.value) return t('admin.orders.liveSyncing')
  return t('admin.orders.live')
})

const liveStatusDetail = computed(() => {
  if (syncError.value) return syncError.value
  if (!lastSyncedAt.value) return t('admin.orders.livePending')
  return t('admin.orders.lastSynced', { time: formatTime(lastSyncedAt.value) })
})

function statusLabel(status: string): string {
  return t(getAdminOrderStatusLabelKey(status))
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

function formatTime(date: Date): string {
  return date.toLocaleTimeString('es-VE', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

onMounted(async () => {
  await loadOrders()
  startPolling()
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onBeforeUnmount(() => {
  stopPolling()
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})

watch(statusFilter, () => {
  loadOrders()
})

async function loadOrders(options: { notify?: boolean; background?: boolean } = {}) {
  const { notify = false, background = false } = options
  if (background) {
    backgroundRefreshing.value = true
  } else {
    loading.value = true
  }
  try {
    const params: Record<string, string> = {}
    if (statusFilter.value) params.status = statusFilter.value
    const result = await $fetch<{ orders: AdminOrder[] }>('/api/admin/orders', { params })
    orders.value = result.orders
    syncError.value = ''
    lastSyncedAt.value = new Date()
    if (notify) toast.showSuccess(t('common.refreshed'))
  } catch (error: any) {
    syncError.value = error?.statusMessage || error?.message || t('admin.orders.liveError')
    if (notify) toast.showError(syncError.value)
  } finally {
    if (background) {
      backgroundRefreshing.value = false
    } else {
      loading.value = false
    }
  }
}

function startPolling() {
  stopPolling()
  if (document.hidden) return
  pollTimer.value = setInterval(() => {
    if (updatingStatusIds.value.size === 0) {
      loadOrders({ background: true })
    }
  }, POLL_INTERVAL_MS)
}

function stopPolling() {
  if (pollTimer.value) {
    clearInterval(pollTimer.value)
    pollTimer.value = null
  }
}

function handleVisibilityChange() {
  if (document.hidden) {
    stopPolling()
    return
  }
  loadOrders({ background: true })
  startPolling()
}

function isStatusUpdating(orderId: string) {
  return updatingStatusIds.value.has(orderId)
}

function setStatusUpdating(orderId: string, updating: boolean) {
  const next = new Set(updatingStatusIds.value)
  if (updating) {
    next.add(orderId)
  } else {
    next.delete(orderId)
  }
  updatingStatusIds.value = next
}

async function updateStatus(order: AdminOrder, newStatus: string) {
  if (order.status === newStatus || isStatusUpdating(order.id)) return

  const previousStatus = order.status
  order.status = newStatus
  setStatusUpdating(order.id, true)

  try {
    await $fetch(`/api/admin/orders/${order.id}`, {
      method: 'PUT',
      body: { status: newStatus },
    })
    toast.showSuccess(t('admin.orders.statusUpdated', { status: statusLabel(newStatus) }))
    await loadOrders({ background: true })
  } catch (error: any) {
    order.status = previousStatus
    toast.showError(error?.statusMessage || t('admin.orders.statusUpdateFailed'))
  } finally {
    setStatusUpdating(order.id, false)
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
  align-items: center;
  gap: 12px;
}

.orders-main :deep(.el-table) {
  --el-table-border-color: rgba(209, 197, 180, 0.6);
  --el-table-header-bg-color: rgba(247, 241, 230, 0.7);
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 24px;
  overflow: hidden;
}

html.layout-stack .orders-toolbar,
html.viewport-phone .orders-toolbar,
html.viewport-compact .orders-toolbar {
  align-items: stretch;
  flex-direction: column;
}
</style>
