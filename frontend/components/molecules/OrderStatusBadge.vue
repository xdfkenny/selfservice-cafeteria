<script setup lang="ts">
import type { OrderStatus } from 'shared/types/index'

const props = defineProps<{
  status: OrderStatus
}>()

const statusConfig: Record<OrderStatus, { type: 'warning' | 'primary' | 'success' | 'info' | 'danger'; label: string }> = {
  pending: { type: 'warning', label: 'Pending' },
  preparing: { type: 'primary', label: 'Preparing' },
  ready: { type: 'success', label: 'Ready' },
  'picked-up': { type: 'info', label: 'Picked Up' },
  cancelled: { type: 'danger', label: 'Cancelled' },
  refunded: { type: 'danger', label: 'Refunded' },
}

import { computed } from 'vue'

const config = computed(() => statusConfig[props.status])
</script>

<template>
  <el-tag
    :type="config.type"
    size="large"
    effect="dark"
    class="order-status-badge"
  >
    {{ config.label }}
  </el-tag>
</template>

<style scoped>
.order-status-badge {
  font-size: 0.85rem;
  font-weight: 600;
  text-transform: capitalize;
  border: none;
}
</style>
