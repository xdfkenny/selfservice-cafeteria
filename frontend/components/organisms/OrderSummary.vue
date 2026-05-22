<script setup lang="ts">
import { ref, computed } from 'vue'
import type { Order } from 'shared/types/index'
import { formatCurrency } from '~/utils/formatCurrency'
import { ArrowUp, ArrowDown } from '@element-plus/icons-vue'
import { useI18n } from '#imports'

const props = defineProps<{
  order: Order
}>()

const { t, locale } = useI18n()

const isExpanded = ref(false)

const discountsTotal = computed(() => props.order.discounts.reduce((sum: number, d: any) => sum + d.amount, 0))

const toggleExpand = () => {
  isExpanded.value = !isExpanded.value
}
</script>

<template>
  <div class="order-summary">
    <div class="order-header" @click="toggleExpand">
      <span class="order-header-title">{{ t('cart.title') }}</span>
      <div class="order-header-info">
        <span class="order-item-count">{{ t('cart.itemCount', { count: order.items.length }) }}</span>
        <el-button :icon="isExpanded ? ArrowUp : ArrowDown" text size="small" />
      </div>
    </div>

    <el-collapse-transition>
      <div v-if="isExpanded" class="order-items">
        <div
          v-for="(item, index) in order.items"
          :key="`${item.productId}-${index}`"
          class="order-item"
        >
          <span class="order-item-name">{{ item.name[locale] || item.name.en }}</span>
          <span class="order-item-qty">x{{ item.quantity }}</span>
          <span class="order-item-price">{{ formatCurrency(item.unitPrice * item.quantity) }}</span>
        </div>
      </div>
    </el-collapse-transition>

    <el-divider />

    <div class="order-totals">
      <div class="order-total-row">
        <span>{{ t('cart.subtotal') }}</span>
        <span>{{ formatCurrency(order.subtotal) }}</span>
      </div>
      <div
        v-for="discount in order.discounts"
        :key="discount.label"
        class="order-total-row order-total-row--discount"
      >
        <span>{{ discount.label }}</span>
        <span>-{{ formatCurrency(discount.amount) }}</span>
      </div>
      <div class="order-total-row">
        <span>{{ t('cart.tax') }}</span>
        <span>{{ formatCurrency(order.tax) }}</span>
      </div>
      <el-divider />
      <div class="order-total-row order-total-row--final">
        <span>{{ t('cart.total') }}</span>
        <span class="order-total-amount">{{ formatCurrency(order.total) }}</span>
      </div>
    </div>

    <el-divider />

    <div class="order-payment">
      <span class="payment-label">{{ t('payment.method') }}</span>
      <el-radio-group :model-value="order.paymentMethod" class="payment-options">
        <el-radio-button value="balance">
          <el-icon><Wallet /></el-icon>
          {{ t('payment.balance') }}
        </el-radio-button>
        <el-radio-button value="split">
          <el-icon><Share /></el-icon>
          {{ t('payment.split') }}
        </el-radio-button>
        <el-radio-button value="cash">
          <el-icon><Money /></el-icon>
          {{ t('payment.cash') }}
        </el-radio-button>
      </el-radio-group>
    </div>
  </div>
</template>

<style scoped>
.order-summary {
  padding: 16px;
  background: #fff;
  border-radius: 12px;
}

.order-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
}

.order-header-title {
  font-size: 1.1rem;
  font-weight: 700;
  color: #2d3748;
}

.order-header-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.order-item-count {
  font-size: 0.85rem;
  color: #718096;
}

.order-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 12px;
}

.order-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.9rem;
}

.order-item-name {
  flex: 1;
  font-weight: 500;
  color: #4a5568;
}

.order-item-qty {
  color: #a0aec0;
  font-size: 0.8rem;
}

.order-item-price {
  font-weight: 600;
  color: #2d3748;
  min-width: 60px;
  text-align: right;
}

.order-totals {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.order-total-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.9rem;
  color: #4a5568;
}

.order-total-row--discount {
  color: #48bb78;
}

.order-total-row--final {
  font-size: 1.2rem;
  font-weight: 700;
}

.order-total-amount {
  color: #1a365d;
}

.order-payment {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.payment-label {
  font-size: 0.95rem;
  font-weight: 600;
  color: #2d3748;
}

.payment-options {
  display: flex;
  gap: 8px;
}

.payment-options :deep(.el-radio-button__inner) {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 12px 16px;
  font-size: 0.85rem;
  border-radius: 8px;
}
</style>
