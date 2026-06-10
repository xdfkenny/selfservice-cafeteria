<template>
  <section class="checkout-review">
    <div class="checkout-review__payment kiosk-payment-card">
      <div class="checkout-review__terminal">
        <span class="checkout-review__terminal-icon kiosk-nfc-rings">
          <KioskIcon :name="selectedPaymentIcon" size="xl" tone="primary" :filled="true" />
        </span>
        <div>
          <span>{{ t('payment.method') }}</span>
          <strong>{{ selectedPaymentLabel }}</strong>
        </div>
      </div>

      <div class="checkout-review__amount">
        <span>{{ t('checkout.amountDue') }}</span>
        <strong>{{ formatCurrency(order.total) }}</strong>
      </div>

      <div v-if="selectedPaymentMethod === 'card'" class="checkout-review__payment-options">
        <span><KioskIcon name="contactless" size="sm" tone="primary" /> NFC</span>
        <span><KioskIcon name="credit_card" size="sm" tone="steel" /> EMV</span>
        <span><KioskIcon name="swap_horiz" size="sm" tone="accent" /> Swipe</span>
      </div>
      <div v-else class="checkout-review__payment-options">
        <span><KioskIcon name="lock" size="sm" tone="primary" /> PIN</span>
        <span><KioskIcon name="verified_user" size="sm" tone="steel" /> {{ t('checkout.steps.verify') }}</span>
        <span><KioskIcon name="account_balance_wallet" size="sm" tone="accent" /> {{ t('payment.balance') }}</span>
      </div>
    </div>

    <aside class="checkout-review__summary kiosk-card">
      <div class="checkout-review__summary-head">
        <span>{{ t('cart.title') }}</span>
        <strong>{{ t('cart.itemCount', { count: itemCount }) }}</strong>
      </div>

      <div class="checkout-review__items">
        <div
          v-for="(item, index) in order.items"
          :key="`${item.productId}-${index}`"
          class="checkout-review__item"
        >
          <NuxtImg :src="item.image" :alt="item.name[locale] || item.name.en" width="72" height="72" fit="cover" />
          <div>
            <strong>{{ item.name[locale] || item.name.en }}</strong>
            <span>{{ t(`product.portions.${item.portion}`) }} x{{ item.quantity }}</span>
          </div>
          <b>{{ formatCurrency(item.unitPrice * item.quantity) }}</b>
        </div>
      </div>

      <dl class="checkout-review__totals">
        <div>
          <dt>{{ t('cart.subtotal') }}</dt>
          <dd>{{ formatCurrency(order.subtotal) }}</dd>
        </div>
        <div v-for="discount in order.discounts" :key="discount.label" class="is-discount">
          <dt>{{ discount.label }}</dt>
          <dd>-{{ formatCurrency(discount.amount) }}</dd>
        </div>
        <div>
          <dt>{{ t('cart.tax') }}</dt>
          <dd>{{ formatCurrency(order.tax) }}</dd>
        </div>
        <div class="is-total">
          <dt>{{ t('cart.total') }}</dt>
          <dd>{{ formatCurrency(order.total) }}</dd>
        </div>
      </dl>

      <div v-if="selectedPaymentMethod === 'balance'" class="checkout-review__balance" :class="{ 'is-low': !canCoverPayment }">
        <div>
          <span>{{ t('payment.balance') }}</span>
          <strong>{{ formatCurrency(currentBalance) }}</strong>
        </div>
        <div>
          <span>{{ t('checkout.projectedBalance') }}</span>
          <strong>{{ formatCurrency(projectedRemainingBalance) }}</strong>
        </div>
      </div>
      <div v-else class="checkout-review__terminal-note">
        <KioskIcon name="contactless" size="md" tone="primary" :filled="true" />
        <div>
          <strong>{{ t('payment.cardTerminalReady') }}</strong>
          <span>{{ t('payment.cardTerminalSecure') }}</span>
        </div>
      </div>
    </aside>
  </section>
</template>

<script setup lang="ts">
import type { Order } from 'shared/types/index'
import { formatCurrency } from '~/utils/formatCurrency'
import { useI18n } from '#imports'

defineProps<{
  order: Order
  selectedPaymentMethod: 'balance' | 'card'
  selectedPaymentLabel: string
  selectedPaymentIcon: string
  itemCount: number
  currentBalance: number
  projectedRemainingBalance: number
  canCoverPayment: boolean
}>()

const { t, locale } = useI18n()
</script>

<style scoped>
.checkout-review {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(320px, 0.92fr);
  align-items: stretch;
  gap: 18px;
  min-height: 100%;
}

.checkout-review__payment,
.checkout-review__summary {
  padding: 30px;
}

.checkout-review__payment {
  display: grid;
  align-content: center;
  gap: 28px;
  overflow: hidden;
}

.checkout-review__terminal {
  display: flex;
  align-items: center;
  gap: 20px;
}

.checkout-review__terminal-icon {
  width: 108px;
  height: 108px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.78);
}

.checkout-review__terminal strong {
  display: block;
  margin-top: 6px;
  color: var(--kiosk-text);
  font-size: 2rem;
  font-weight: 1000;
  line-height: 1;
}

.checkout-review__amount span,
.checkout-review__terminal span {
  display: block;
  color: var(--kiosk-ember-strong);
  font-size: 0.78rem;
  font-weight: 1000;
  line-height: 1.1;
  text-transform: uppercase;
}

.checkout-review__amount strong {
  display: block;
  margin-top: 10px;
  color: var(--kiosk-ember-strong);
  font-family: var(--kiosk-display-font);
  font-size: 9.5rem;
  font-weight: 900;
  line-height: 0.82;
  overflow-wrap: anywhere;
}

.checkout-review__payment-options {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.checkout-review__payment-options span {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 64px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.68);
  color: var(--kiosk-text);
  font-weight: 1000;
}

.checkout-review__summary {
  display: flex;
  min-height: 0;
  flex-direction: column;
  gap: 16px;
}

.checkout-review__summary-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.checkout-review__summary-head span {
  color: var(--kiosk-text-muted);
  font-size: 0.78rem;
  font-weight: 1000;
  text-transform: uppercase;
}

.checkout-review__summary-head strong {
  color: var(--kiosk-text);
  font-size: 1.2rem;
  font-weight: 1000;
}

.checkout-review__items {
  display: flex;
  max-height: 36vh;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
  padding-right: 2px;
}

.checkout-review__item {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  padding: 10px;
  border-radius: 8px;
  background: rgba(92, 109, 112, 0.07);
}

.checkout-review__item img {
  width: 72px;
  height: 72px;
  border-radius: 8px;
  object-fit: cover;
}

.checkout-review__item strong,
.checkout-review__item span {
  display: block;
}

.checkout-review__item strong {
  overflow: hidden;
  color: var(--kiosk-text);
  font-weight: 1000;
  line-height: 1.1;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.checkout-review__item span {
  margin-top: 4px;
  color: var(--kiosk-text-muted);
  font-size: 0.82rem;
  font-weight: 800;
}

.checkout-review__item b {
  color: var(--kiosk-text);
  font-weight: 1000;
}

.checkout-review__totals {
  display: grid;
  gap: 9px;
  margin: 0;
  padding: 16px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.72);
}

.checkout-review__totals div,
.checkout-review__balance div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.checkout-review__totals dt,
.checkout-review__totals dd {
  margin: 0;
  color: var(--kiosk-text-muted);
  font-weight: 900;
}

.checkout-review__totals dd {
  color: var(--kiosk-text);
}

.checkout-review__totals .is-discount dt,
.checkout-review__totals .is-discount dd {
  color: var(--kiosk-success);
}

.checkout-review__totals .is-total {
  padding-top: 10px;
  border-top: 1px dashed rgba(92, 109, 112, 0.24);
}

.checkout-review__totals .is-total dt,
.checkout-review__totals .is-total dd {
  color: var(--kiosk-text);
  font-size: 1.04rem;
  font-weight: 1000;
}

.checkout-review__totals .is-total dd {
  color: var(--kiosk-ember-strong);
  font-family: var(--kiosk-display-font);
  font-size: 2.2rem;
  line-height: 0.9;
}

.checkout-review__balance {
  display: grid;
  gap: 9px;
  margin-top: auto;
  padding: 16px;
  border-radius: 8px;
  background: rgba(86, 163, 166, 0.12);
}

.checkout-review__balance.is-low {
  background: rgba(213, 0, 0, 0.1);
}

.checkout-review__balance span,
.checkout-review__balance strong {
  display: block;
  color: var(--kiosk-text-muted);
  font-size: 0.86rem;
  font-weight: 900;
}

.checkout-review__balance strong {
  color: var(--kiosk-text);
  font-size: 1rem;
}

.checkout-review__terminal-note {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: auto;
  padding: 16px;
  border: 1px solid rgba(20, 110, 104, 0.18);
  border-radius: 8px;
  background: rgba(20, 110, 104, 0.08);
}

.checkout-review__terminal-note strong,
.checkout-review__terminal-note span {
  display: block;
}

.checkout-review__terminal-note strong {
  color: var(--kiosk-text);
  font-weight: 1000;
}

.checkout-review__terminal-note span {
  margin-top: 3px;
  color: var(--kiosk-text-muted);
  font-size: 0.84rem;
  font-weight: 800;
}

.kiosk-nfc-rings {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.kiosk-nfc-rings::before,
.kiosk-nfc-rings::after {
  content: '';
  position: absolute;
  border: 2px solid var(--kiosk-ember);
  border-radius: 50%;
  animation: nfc-ring 2s ease-out infinite;
}

.kiosk-nfc-rings::before {
  width: 140%;
  height: 140%;
  animation-delay: 0s;
}

.kiosk-nfc-rings::after {
  width: 180%;
  height: 180%;
  animation-delay: 0.5s;
  opacity: 0.5;
}

@keyframes nfc-ring {
  0% {
    opacity: 0.8;
    transform: scale(0.8);
  }
  100% {
    opacity: 0;
    transform: scale(1.3);
  }
}
</style>

<style>
html.layout-stack .checkout-review {
  grid-template-columns: 1fr;
}

html.layout-stack .checkout-review__amount strong {
  font-size: 6rem;
}

html.layout-stack .checkout-review__payment-options {
  grid-template-columns: 1fr;
}

html.layout-stack .checkout-review__item {
  grid-template-columns: 64px minmax(0, 1fr);
}

html.layout-stack .checkout-review__item b {
  grid-column: 2;
}

html.layout-stack .checkout-review__payment,
html.layout-stack .checkout-review__summary,
html.viewport-phone .checkout-review__payment,
html.viewport-phone .checkout-review__summary,
html.viewport-compact .checkout-review__payment,
html.viewport-compact .checkout-review__summary {
  padding: 20px;
}

html.viewport-phone .checkout-review__amount strong,
html.viewport-compact .checkout-review__amount strong {
  font-size: 4.8rem;
}

html.viewport-phone .checkout-review__terminal,
html.viewport-compact .checkout-review__terminal {
  align-items: flex-start;
  flex-direction: column;
}
</style>
