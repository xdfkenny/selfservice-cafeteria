<script setup lang="ts">
import { computed } from 'vue'
import type { Order, User } from 'shared/types/index'
import { formatCurrency } from '~/utils/formatCurrency'
import { Tickets } from '@element-plus/icons-vue'
import { useI18n, useNuxtApp } from '#imports'

const props = defineProps<{
  order: Order
  user: User
}>()

const { t, locale } = useI18n()

const { $dayjs: dayjs } = useNuxtApp()

const formattedDate = computed(() => dayjs(props.order.createdAt).format('YYYY-MM-DD HH:mm'))

const itemsTotal = computed(() => props.order.items.reduce((sum: number, item: any) => sum + item.unitPrice * item.quantity, 0))
</script>

<template>
  <div class="receipt">
    <div class="receipt-header">
      <div class="receipt-logo">
        <NuxtImg
          src="/logo-school.png"
          alt="School Logo"
          width="80"
          height="80"
          fit="contain"
        />
      </div>
      <h1 class="receipt-school">{{ t('receipt.school') }}</h1>
      <h2 class="receipt-cafeteria">{{ t('receipt.cafeteria') }}</h2>
      <h3 class="receipt-title">{{ t('receipt.title') }}</h3>
    </div>

    <div class="receipt-order-number">
      {{ t('receipt.orderNumber', { number: order.orderNumber }) }}
    </div>

    <div class="receipt-meta">
      <div class="receipt-meta-row">
        <span>{{ t('receipt.date') }}:</span>
        <span>{{ formattedDate }}</span>
      </div>
      <div class="receipt-meta-row">
        <span>{{ t('account.title') }}:</span>
        <span>{{ user.name }} ({{ user.grade }})</span>
      </div>
      <div class="receipt-meta-row">
        <span>{{ t('payment.method') }}:</span>
        <span class="capitalize">{{ order.paymentMethod }}</span>
      </div>
    </div>

    <el-divider />

    <div class="receipt-items">
      <div class="receipt-items-header">
        <span>{{ t('receipt.items') }}</span>
        <span>{{ t('receipt.total') }}</span>
      </div>
      <div
        v-for="(item, index) in order.items"
        :key="`${item.productId}-${index}`"
        class="receipt-item"
      >
        <div class="receipt-item-info">
          <span class="receipt-item-name">{{ item.name[locale] || item.name.en }}</span>
          <span class="receipt-item-meta">
            {{ item.quantity }}x {{ formatCurrency(item.unitPrice) }}
          </span>
        </div>
        <span class="receipt-item-total">{{ formatCurrency(item.unitPrice * item.quantity) }}</span>
      </div>
    </div>

    <el-divider />

    <div class="receipt-totals">
      <div class="receipt-total-row">
        <span>{{ t('receipt.subtotal') }}</span>
        <span>{{ formatCurrency(order.subtotal) }}</span>
      </div>
      <div
        v-for="discount in order.discounts"
        :key="discount.label"
        class="receipt-total-row receipt-total-row--discount"
      >
        <span>{{ discount.label }}</span>
        <span>-{{ formatCurrency(discount.amount) }}</span>
      </div>
      <div class="receipt-total-row">
        <span>{{ t('receipt.total') }}</span>
        <span class="receipt-total-amount">{{ formatCurrency(order.total) }}</span>
      </div>
    </div>

    <el-divider />

    <div class="receipt-qr">
      <div class="qr-placeholder">
        <el-icon :size="48" color="#a0aec0"><Tickets /></el-icon>
        <p>{{ t('receipt.scanQr') }}</p>
      </div>
    </div>

    <div class="receipt-barcode">
      <div class="barcode-placeholder">
        <div class="barcode-bars">
          <div v-for="i in 40" :key="i" class="bar" :style="{ width: `${2 + Math.random() * 4}px` }" />
        </div>
        <span class="barcode-text">{{ order.orderNumber }}</span>
      </div>
    </div>

    <div class="receipt-footer">
      <p class="receipt-thankyou">{{ t('receipt.thankYou') }}</p>
      <p class="receipt-footer-note">{{ t('receipt.footer') }}</p>
    </div>
  </div>
</template>

<style scoped>
.receipt {
  max-width: 400px;
  margin: 0 auto;
  padding: 24px 20px;
  background: #fff;
  font-size: 0.85rem;
  color: #2d3748;
}

.receipt-header {
  text-align: center;
  margin-bottom: 20px;
}

.receipt-logo {
  margin-bottom: 8px;
  display: flex;
  justify-content: center;
}

.receipt-school {
  font-size: 1.1rem;
  font-weight: 700;
  margin: 0;
  color: #1a365d;
}

.receipt-cafeteria {
  font-size: 0.9rem;
  font-weight: 600;
  margin: 4px 0;
  color: #4a5568;
}

.receipt-title {
  font-size: 1rem;
  font-weight: 700;
  margin: 8px 0 0;
  color: #2d3748;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.receipt-order-number {
  text-align: center;
  font-size: 1.5rem;
  font-weight: 800;
  color: #1a365d;
  letter-spacing: 2px;
  margin: 12px 0;
}

.receipt-meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 12px;
}

.receipt-meta-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.8rem;
  color: #4a5568;
}

.receipt-items-header {
  display: flex;
  justify-content: space-between;
  font-weight: 700;
  font-size: 0.8rem;
  color: #718096;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 8px;
}

.receipt-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 0;
}

.receipt-item-info {
  display: flex;
  flex-direction: column;
}

.receipt-item-name {
  font-weight: 600;
  font-size: 0.85rem;
}

.receipt-item-meta {
  font-size: 0.75rem;
  color: #a0aec0;
}

.receipt-item-total {
  font-weight: 600;
}

.receipt-totals {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.receipt-total-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.85rem;
}

.receipt-total-row--discount {
  color: #48bb78;
}

.receipt-total-amount {
  font-size: 1.2rem;
  font-weight: 800;
  color: #1a365d;
}

.receipt-qr {
  display: flex;
  justify-content: center;
  margin: 16px 0;
}

.qr-placeholder {
  width: 140px;
  height: 140px;
  border: 2px dashed #cbd5e0;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.qr-placeholder p {
  font-size: 0.7rem;
  color: #a0aec0;
  text-align: center;
  margin: 0;
  padding: 0 8px;
}

.receipt-barcode {
  display: flex;
  justify-content: center;
  margin: 12px 0;
}

.barcode-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.barcode-bars {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 50px;
}

.bar {
  height: 100%;
  background: #2d3748;
}

.barcode-text {
  font-size: 0.8rem;
  font-weight: 600;
  color: #4a5568;
  letter-spacing: 2px;
}

.receipt-footer {
  text-align: center;
  margin-top: 20px;
}

.receipt-thankyou {
  font-size: 1rem;
  font-weight: 700;
  color: #48bb78;
  margin: 0 0 4px;
}

.receipt-footer-note {
  font-size: 0.7rem;
  color: #a0aec0;
  margin: 0;
}

@media print {
  .receipt {
    max-width: 100%;
    padding: 0;
    margin: 0;
    box-shadow: none;
  }

  .receipt-qr,
  .receipt-barcode {
    page-break-inside: avoid;
  }
}
</style>
