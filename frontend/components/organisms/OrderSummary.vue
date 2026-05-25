<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Order } from 'shared/types/index'
import { formatCurrency } from '~/utils/formatCurrency'
import { ArrowDown, ArrowUp, Wallet } from '@element-plus/icons-vue'
import { useI18n } from '#imports'

const props = defineProps<{
  order: Order
}>()

const { t, locale } = useI18n()

const isExpanded = ref(true)
const totalQuantity = computed(() => props.order.items.reduce((sum, item) => sum + item.quantity, 0))
const paymentMethodLabel = computed(() => {
  if (props.order.paymentMethod === 'cash') return t('payment.cash')
  if (props.order.paymentMethod === 'split') return t('payment.split')
  return t('payment.balance')
})

function toggleExpand() {
  isExpanded.value = !isExpanded.value
}
</script>

<template>
  <div class="order-summary">
    <div class="order-header" @click="toggleExpand">
      <div class="order-heading">
        <span class="order-header-title">{{ t('checkout.steps.review') }}</span>
        <span class="order-header-subtitle">{{ t('cart.title') }}</span>
      </div>
      <div class="order-header-info">
        <span class="order-item-count">{{ t('cart.itemCount', { count: totalQuantity }) }}</span>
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
      <div class="order-total-row order-total-row--final">
        <span>{{ t('cart.total') }}</span>
        <span class="order-total-amount">{{ formatCurrency(order.total) }}</span>
      </div>
    </div>

    <div class="order-payment">
      <span class="payment-label">{{ t('payment.method') }}</span>
      <div class="payment-method-card">
        <el-icon><Wallet /></el-icon>
        <span>{{ paymentMethodLabel }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.order-summary {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 18px;
  background: var(--kiosk-surface-strong);
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: var(--kiosk-radius-lg);
  box-shadow: var(--kiosk-shadow-soft);
}

.order-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 2px 0;
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
}

.order-heading {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.order-header-title {
  font-size: 1.15rem;
  font-weight: 900;
  color: var(--kiosk-text);
  line-height: 1.1;
}

.order-header-subtitle {
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

.order-header-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.order-item-count {
  font-size: 0.85rem;
  color: var(--kiosk-primary-strong);
  font-weight: 800;
}

.order-items {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.order-item {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  padding: 10px 12px;
  border: 1px solid rgba(216, 226, 238, 0.74);
  border-radius: 12px;
  background: var(--kiosk-surface-soft);
  font-size: 0.92rem;
}

.order-item-name {
  flex: 1;
  min-width: 0;
  font-weight: 800;
  color: var(--kiosk-text);
}

.order-item-qty {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 9px;
  border: 1px solid var(--kiosk-border);
  border-radius: 999px;
  background: #fff;
  color: var(--kiosk-text-muted);
  font-size: 0.82rem;
  font-weight: 800;
}

.order-item-price {
  font-weight: 900;
  color: var(--kiosk-text);
  min-width: 86px;
  text-align: right;
}

.order-totals {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: 16px;
  background: linear-gradient(180deg, #f8fbff 0%, #ffffff 100%);
}

.order-total-row {
  display: flex;
  justify-content: space-between;
  gap: 18px;
  font-size: 0.94rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

.order-total-row--discount {
  color: var(--kiosk-success);
}

.order-total-row--final {
  margin-top: 6px;
  padding-top: 12px;
  border-top: 1px dashed var(--kiosk-border);
  font-size: 1.22rem;
  font-weight: 900;
  color: var(--kiosk-text);
}

.order-total-amount {
  color: var(--kiosk-primary-strong);
}

.order-payment {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.payment-label {
  font-size: 0.95rem;
  font-weight: 900;
  color: var(--kiosk-text);
}

.payment-method-card {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  padding: 12px 16px;
  border: 1px solid var(--kiosk-border);
  border-radius: 12px;
  background: rgba(22, 119, 255, 0.08);
  font-size: 0.9rem;
  font-weight: 800;
  color: var(--kiosk-primary-strong);
}

:global(html.layout-stack) .order-item {
  align-items: flex-start;
  flex-wrap: wrap;
}

:global(html.layout-stack) .order-item-name {
  flex-basis: 100%;
}

:global(html.layout-stack) .payment-method-card {
  justify-content: center;
}
</style>
