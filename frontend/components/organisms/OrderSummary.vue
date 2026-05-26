<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Order } from 'shared/types/index'
import { PAYMENT_PRESENTATION } from '~/constants/kioskPresentation'
import { formatCurrency } from '~/utils/formatCurrency'
import { useI18n } from '#imports'

const props = defineProps<{
  order: Order
}>()

const { t, locale } = useI18n()
const isExpanded = ref(true)

const totalQuantity = computed(() => props.order.items.reduce((sum, item) => sum + item.quantity, 0))
const paymentPresentation = computed(() => PAYMENT_PRESENTATION[props.order.paymentMethod] || PAYMENT_PRESENTATION.balance)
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
  <section class="order-summary">
    <button type="button" class="order-summary__header" @click="toggleExpand">
      <div class="order-summary__heading">
        <span class="kiosk-chip kiosk-chip--primary">{{ t('checkout.steps.review') }}</span>
        <div>
          <h3 class="order-summary__title">{{ t('cart.title') }}</h3>
          <p class="order-summary__subtitle">{{ t('cart.itemCount', { count: totalQuantity }) }}</p>
        </div>
      </div>
      <span class="order-summary__toggle">
        <KioskIcon :name="isExpanded ? 'expand_less' : 'expand_more'" size="lg" tone="steel" />
      </span>
    </button>

    <transition name="fade">
      <div v-if="isExpanded" class="order-summary__items">
        <div
          v-for="(item, index) in order.items"
          :key="`${item.productId}-${index}`"
          class="order-summary__item"
        >
          <div class="order-summary__item-copy">
            <span class="order-summary__item-name">{{ item.name[locale] || item.name.en }}</span>
            <span class="order-summary__item-meta">{{ t(`product.portions.${item.portion}`) }} · x{{ item.quantity }}</span>
          </div>
          <strong class="order-summary__item-price">{{ formatCurrency(item.unitPrice * item.quantity) }}</strong>
        </div>
      </div>
    </transition>

    <div class="order-summary__totals">
      <div class="order-summary__row">
        <span>{{ t('cart.subtotal') }}</span>
        <strong>{{ formatCurrency(order.subtotal) }}</strong>
      </div>
      <div
        v-for="discount in order.discounts"
        :key="discount.label"
        class="order-summary__row order-summary__row--discount"
      >
        <span>{{ discount.label }}</span>
        <strong>-{{ formatCurrency(discount.amount) }}</strong>
      </div>
      <div class="order-summary__row">
        <span>{{ t('cart.tax') }}</span>
        <strong>{{ formatCurrency(order.tax) }}</strong>
      </div>
      <div class="order-summary__row order-summary__row--final">
        <span>{{ t('cart.total') }}</span>
        <strong>{{ formatCurrency(order.total) }}</strong>
      </div>
    </div>

    <div class="order-summary__payment" :style="{ '--payment-surface': paymentPresentation.surface || 'rgba(20, 110, 104, 0.1)' }">
      <div class="order-summary__payment-icon">
        <KioskIcon
          :name="paymentPresentation.icon"
          size="md"
          :tone="paymentPresentation.tone as any"
          :filled="Boolean(paymentPresentation.filled)"
        />
      </div>
      <div>
        <span class="order-summary__payment-label">{{ t('payment.method') }}</span>
        <strong class="order-summary__payment-value">{{ paymentMethodLabel }}</strong>
      </div>
    </div>
  </section>
</template>

<style scoped>
.order-summary {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 28px;
  background: linear-gradient(180deg, rgba(255, 251, 244, 0.98) 0%, rgba(243, 235, 224, 0.92) 100%);
  box-shadow: var(--kiosk-shadow-soft);
}

.order-summary__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 0;
  border: 0;
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.order-summary__heading {
  display: flex;
  align-items: center;
  gap: 12px;
}

.order-summary__title {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.5rem;
  line-height: 0.95;
  text-transform: uppercase;
  color: var(--kiosk-text);
}

.order-summary__subtitle {
  margin: 6px 0 0;
  color: var(--kiosk-text-muted);
  font-size: 0.84rem;
  font-weight: 800;
}

.order-summary__toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.78);
  border: 1px solid rgba(209, 197, 180, 0.9);
}

.order-summary__items {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.order-summary__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 20px;
  background: rgba(255, 253, 248, 0.9);
  border: 1px solid rgba(209, 197, 180, 0.8);
}

.order-summary__item-copy {
  min-width: 0;
}

.order-summary__item-name,
.order-summary__item-meta {
  display: block;
}

.order-summary__item-name {
  color: var(--kiosk-text);
  font-weight: 900;
}

.order-summary__item-meta {
  margin-top: 4px;
  color: var(--kiosk-text-muted);
  font-size: 0.8rem;
  font-weight: 700;
}

.order-summary__item-price {
  font-family: var(--kiosk-display-font);
  font-size: 1.18rem;
  line-height: 0.95;
  color: var(--kiosk-text);
}

.order-summary__totals {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.74);
  border: 1px solid rgba(209, 197, 180, 0.76);
}

.order-summary__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: var(--kiosk-text-muted);
  font-size: 0.9rem;
  font-weight: 800;
}

.order-summary__row strong {
  color: var(--kiosk-text);
}

.order-summary__row--discount {
  color: var(--kiosk-success);
}

.order-summary__row--discount strong {
  color: var(--kiosk-success);
}

.order-summary__row--final {
  padding-top: 12px;
  border-top: 1px dashed rgba(209, 197, 180, 0.94);
  color: var(--kiosk-text);
  font-size: 1rem;
}

.order-summary__row--final strong {
  font-family: var(--kiosk-display-font);
  font-size: 1.9rem;
  line-height: 0.92;
  color: var(--kiosk-accent);
}

.order-summary__payment {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 20px;
  background: var(--payment-surface);
}

.order-summary__payment-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.7);
}

.order-summary__payment-label,
.order-summary__payment-value {
  display: block;
}

.order-summary__payment-label {
  font-size: 0.78rem;
  font-weight: 800;
  color: var(--kiosk-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.order-summary__payment-value {
  margin-top: 4px;
  color: var(--kiosk-text);
  font-weight: 900;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

:global(html.layout-stack) .order-summary__heading,
:global(html.viewport-phone) .order-summary__heading,
:global(html.viewport-compact) .order-summary__heading {
  align-items: flex-start;
  flex-direction: column;
}

:global(html.layout-stack) .order-summary__item,
:global(html.viewport-phone) .order-summary__item,
:global(html.viewport-compact) .order-summary__item {
  align-items: flex-start;
  flex-direction: column;
}
</style>
