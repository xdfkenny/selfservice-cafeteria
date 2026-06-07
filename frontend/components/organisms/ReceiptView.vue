<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import type { Order, User } from 'shared/types/index'
import { formatCurrency } from '~/utils/formatCurrency'
import QrcodeVue from 'qrcode.vue'
import JsBarcode from 'jsbarcode'
import { useI18n, useNuxtApp } from '#imports'

const props = defineProps<{
  order: Order
  user: User
}>()

const { t, locale } = useI18n()

const { $dayjs: dayjs } = useNuxtApp()

const formattedDate = computed(() => dayjs(props.order.createdAt).format('YYYY-MM-DD HH:mm'))
const barcodeSvgRef = ref<SVGSVGElement | null>(null)
const paymentMethodLabel = computed(() => {
  if (props.order.paymentMethod === 'card') return t('payment.card')
  if (props.order.paymentMethod === 'cash') return t('payment.cash')
  if (props.order.paymentMethod === 'split') return t('payment.split')
  return t('payment.balance')
})

const receiptUrl = computed(() => {
  const origin = import.meta.client ? window.location.origin : ''
  return `${origin}/confirmation?orderId=${props.order.id}`
})

function renderBarcode() {
  if (!barcodeSvgRef.value) return
  JsBarcode(barcodeSvgRef.value, props.order.orderNumber || props.order.id, {
    format: 'CODE128',
    displayValue: true,
    height: 46,
    margin: 0,
    fontSize: 14,
    lineColor: '#102033',
  })
}

onMounted(() => {
  renderBarcode()
})

watch(() => props.order.orderNumber, async () => {
  await nextTick()
  renderBarcode()
})
</script>

<template>
  <div class="receipt">
    <div class="receipt-header">
      <div class="receipt-logo">
        <NuxtImg
          src="/LOGO.png"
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
        <span>{{ paymentMethodLabel }}</span>
      </div>
    </div>

    <el-divider />

    <div class="receipt-items">
      <div class="receipt-items-header">
        <span>{{ t('receipt.items') }}</span>
        <span>{{ t('receipt.lineTotal') }}</span>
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
      <div class="receipt-total-row">
        <span>{{ t('receipt.tax') }}</span>
        <span>{{ formatCurrency(order.tax) }}</span>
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
      <div class="qr-code">
        <QrcodeVue :value="receiptUrl" :size="132" level="M" />
        <p>{{ t('receipt.scanQr') }}</p>
      </div>
    </div>

    <div class="receipt-barcode">
      <svg ref="barcodeSvgRef" class="barcode-svg" aria-label="Order barcode" />
    </div>

    <div class="receipt-footer">
      <p class="receipt-thankyou">{{ t('receipt.thankYou') }}</p>
      <p class="receipt-footer-note">{{ t('receipt.footer') }}</p>
    </div>
  </div>
</template>

<style scoped>
.receipt {
  width: min(100%, 460px);
  margin: 0 auto;
  padding: 24px 20px;
  background: var(--kiosk-surface-strong);
  font-size: 0.85rem;
  color: var(--kiosk-text);
  box-sizing: border-box;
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
  font-weight: 900;
  margin: 0;
  color: var(--kiosk-text);
}

.receipt-cafeteria {
  font-size: 0.9rem;
  font-weight: 800;
  margin: 4px 0;
  color: var(--kiosk-text-muted);
}

.receipt-title {
  font-size: 1rem;
  font-weight: 900;
  margin: 8px 0 0;
  color: var(--kiosk-text);
  text-transform: uppercase;
  letter-spacing: 0;
}

.receipt-order-number {
  text-align: center;
  font-size: 1.5rem;
  font-weight: 900;
  color: var(--kiosk-primary-strong);
  letter-spacing: 0;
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
  color: var(--kiosk-text-muted);
  gap: 12px;
}

.receipt-items-header {
  display: flex;
  justify-content: space-between;
  font-weight: 900;
  font-size: 0.8rem;
  color: var(--kiosk-text-muted);
  text-transform: uppercase;
  letter-spacing: 0;
  margin-bottom: 8px;
}

.receipt-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 6px 0;
}

.receipt-item-info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.receipt-item-name {
  font-weight: 800;
  font-size: 0.85rem;
  overflow-wrap: anywhere;
}

.receipt-item-meta {
  font-size: 0.75rem;
  color: var(--kiosk-text-muted);
}

.receipt-item-total {
  font-weight: 900;
}

.receipt-totals {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.receipt-total-row {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  font-size: 0.85rem;
}

.receipt-total-row--discount {
  color: var(--kiosk-success);
}

.receipt-total-amount {
  font-size: 1.2rem;
  font-weight: 900;
  color: var(--kiosk-primary-strong);
}

.receipt-qr {
  display: flex;
  justify-content: center;
  margin: 16px 0;
}

.qr-code {
  width: 156px;
  min-height: 170px;
  border: 1px solid var(--kiosk-border);
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px;
}

.qr-code p {
  font-size: 0.7rem;
  color: var(--kiosk-text-muted);
  text-align: center;
  margin: 0;
}

.receipt-barcode {
  display: flex;
  justify-content: center;
  margin: 12px 0;
}

.barcode-svg {
  width: 260px;
  max-width: 100%;
  height: 70px;
}

.receipt-footer {
  text-align: center;
  margin-top: 20px;
}

.receipt-thankyou {
  font-size: 1rem;
  font-weight: 900;
  color: var(--kiosk-success);
  margin: 0 0 4px;
}

.receipt-footer-note {
  font-size: 0.7rem;
  color: var(--kiosk-text-muted);
  margin: 0;
}

:global(html.viewport-tablet-portrait) .receipt {
  width: min(100%, 520px);
}

:global(html.viewport-phone) .receipt,
:global(html.viewport-compact) .receipt {
  width: 100%;
  padding: 20px 16px;
}

:global(html.viewport-phone) .receipt-meta-row,
:global(html.viewport-phone) .receipt-item,
:global(html.viewport-phone) .receipt-total-row,
:global(html.viewport-compact) .receipt-meta-row,
:global(html.viewport-compact) .receipt-item,
:global(html.viewport-compact) .receipt-total-row {
  align-items: flex-start;
  flex-direction: column;
}

:global(html.viewport-phone) .receipt-items-header,
:global(html.viewport-compact) .receipt-items-header {
  display: none;
}

:global(html.viewport-phone) .receipt-item-total,
:global(html.viewport-phone) .receipt-total-row > span:last-child,
:global(html.viewport-compact) .receipt-item-total,
:global(html.viewport-compact) .receipt-total-row > span:last-child {
  text-align: left;
}

:global(html.viewport-phone) .qr-code,
:global(html.viewport-compact) .qr-code {
  width: min(100%, 180px);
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
