<template>
  <div class="checkout-page" @click="kioskStore.heartbeat()">
    <header class="checkout-hero no-print">
      <KioskButton variant="secondary" size="large" icon="arrow_back" @click="router.push('/menu')">
        {{ t('common.back') }}
      </KioskButton>

      <div class="checkout-hero__copy">
        <span class="kiosk-chip kiosk-chip--primary">{{ t('checkout.steps.verify') }}</span>
        <h1 class="checkout-hero__title">{{ t('checkout.title') }}</h1>
        <p class="checkout-hero__text">{{ t('checkout.reviewHint') }}</p>
      </div>
    </header>

    <section class="checkout-progress no-print">
      <article
        v-for="stage in checkoutStages"
        :key="stage.key"
        class="checkout-progress__chip"
        :class="`checkout-progress__chip--${stageStatus(stage.key)}`"
      >
        <KioskIcon
          :name="stage.icon"
          size="sm"
          :tone="stageTone(stage.key)"
          :filled="stageFilled(stage.key)"
          :class="{ 'checkout-progress__spin': stage.key === 'processing' && orderStep === 'processing' }"
        />
        <span>{{ stage.label }}</span>
      </article>
    </section>

    <div v-if="loading" class="checkout-loading kiosk-surface">
      <el-skeleton :rows="6" animated />
    </div>

    <div v-else-if="currentOrder" class="checkout-layout kiosk-split-layout kiosk-split-layout--side-first">
      <aside class="checkout-summary kiosk-split-side kiosk-scroll-panel">
        <section class="checkout-summary__amount">
          <span class="checkout-summary__label">{{ t('checkout.amountDue') }}</span>
          <strong class="checkout-summary__value">{{ formatCurrency(currentOrder.total) }}</strong>
          <div class="checkout-summary__meta">
            <span>{{ t('cart.itemCount', { count: currentOrderItemCount }) }}</span>
            <span>{{ formatCurrency(currentOrder.subtotal) }} + {{ formatCurrency(currentOrder.tax) }}</span>
          </div>
        </section>

        <section class="checkout-summary__balance">
          <div class="checkout-summary__balance-row">
            <span>{{ t('payment.balance') }}</span>
            <strong>{{ formatCurrency(userStore.balance) }}</strong>
          </div>
          <div class="checkout-summary__balance-row">
            <span>{{ t('checkout.projectedBalance') }}</span>
            <strong :class="{ 'checkout-summary__balance-row--danger': !canCoverPayment }">
              {{ formatCurrency(projectedRemainingBalance) }}
            </strong>
          </div>
          <p class="checkout-summary__note" :class="{ 'checkout-summary__note--danger': !canCoverPayment }">
            {{ canCoverPayment ? t('checkout.verifyHint') : t('payment.insufficientFunds') }}
          </p>
        </section>

        <OrderSummary :order="currentOrder" />
      </aside>

      <section class="checkout-stage kiosk-split-main">
        <div v-if="orderStep === 'pin'" class="checkout-panel animate-slide-in-up">
          <div class="checkout-panel__header">
            <span class="kiosk-chip kiosk-chip--primary">{{ t('checkout.steps.verify') }}</span>
            <h2>{{ t('checkout.verifyPin') }}</h2>
            <p>{{ t('checkout.verifyHint') }}</p>
          </div>

          <div class="checkout-panel__band">
            <span>{{ t('checkout.amountDue') }}</span>
            <strong>{{ formatCurrency(currentOrder.total) }}</strong>
          </div>

          <PinKeypad
            ref="pinKeypadRef"
            :min-digits="4"
            :max-digits="6"
            :current-attempts="authStore.pinAttempts"
            :max-attempts="3"
            @complete="onPaymentPinComplete"
            @back="router.push('/menu')"
            @lockout="orderStep = 'error'"
          />
        </div>

        <div v-else-if="orderStep === 'processing'" class="checkout-panel checkout-panel--status animate-fade-in">
          <div class="checkout-panel__status-icon checkout-panel__status-icon--processing">
            <KioskIcon name="autorenew" size="xl" tone="accent" :filled="true" class="checkout-panel__spinner" />
          </div>
          <h2>{{ t('checkout.processing') }}</h2>
          <p>{{ t('checkout.processingHint', { amount: formatCurrency(currentOrder.total) }) }}</p>
          <div class="checkout-panel__band">
            <span>{{ t('checkout.amountDue') }}</span>
            <strong>{{ formatCurrency(currentOrder.total) }}</strong>
          </div>
        </div>

        <div v-else-if="orderStep === 'success'" class="checkout-panel checkout-panel--status animate-fade-in">
          <div class="checkout-panel__status-icon checkout-panel__status-icon--success">
            <KioskIcon name="check_circle" size="xl" tone="success" :filled="true" />
          </div>
          <h2 class="checkout-panel__title--success">{{ t('checkout.success') }}</h2>
          <p class="checkout-panel__order-number">{{ t('checkout.orderNumber', { number: orderStore.orderNumber || 'N/A' }) }}</p>
          <p>{{ t('checkout.remainingBalance', { balance: formatCurrency(userStore.balance) }) }}</p>
          <div class="checkout-panel__actions">
            <KioskButton variant="primary" size="xlarge" icon="receipt_long" @click="router.push('/confirmation')">
              {{ t('checkout.done') }}
            </KioskButton>
          </div>
        </div>

        <div v-else-if="orderStep === 'error'" class="checkout-panel checkout-panel--status animate-fade-in">
          <div class="checkout-panel__status-icon checkout-panel__status-icon--error">
            <KioskIcon name="warning" size="xl" tone="danger" :filled="true" />
          </div>
          <h2 class="checkout-panel__title--danger">{{ t('common.error') }}</h2>
          <p>{{ checkoutError || t('checkout.retryHint') }}</p>
          <div class="checkout-panel__actions">
            <KioskButton variant="secondary" size="large" icon="restaurant_menu" @click="router.push('/menu')">
              {{ t('cart.addMore') }}
            </KioskButton>
            <KioskButton variant="primary" size="large" icon="replay" @click="orderStep = 'pin'">
              {{ t('common.retry') }}
            </KioskButton>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { CHECKOUT_STAGE_PRESENTATION } from '~/constants/kioskPresentation'
import { useAuthStore } from '~/stores/auth.store'
import { useCartStore } from '~/stores/cart.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useOrderStore } from '~/stores/order.store'
import { useUserStore } from '~/stores/user.store'
import type { Order } from 'shared/types/index'
import { formatCurrency } from '~/utils/formatCurrency'
import { useI18n, useRouter, definePageMeta } from '#imports'

definePageMeta({
  middleware: 'auth',
})

const router = useRouter()
const authStore = useAuthStore()
const cartStore = useCartStore()
const kioskStore = useKioskStore()
const orderStore = useOrderStore()
const userStore = useUserStore()
const { t } = useI18n()

const loading = ref(false)
const orderStep = ref<'pin' | 'processing' | 'success' | 'error'>('pin')
const pinKeypadRef = ref<any>(null)
const currentOrder = ref<Order | null>(null)
const checkoutError = ref('')

const checkoutStages = computed(() => [
  { key: 'review', label: t('checkout.steps.review'), icon: CHECKOUT_STAGE_PRESENTATION.review.icon },
  { key: 'verify', label: t('checkout.steps.verify'), icon: CHECKOUT_STAGE_PRESENTATION.verify.icon },
  { key: 'processing', label: t('checkout.steps.processing'), icon: CHECKOUT_STAGE_PRESENTATION.processing.icon },
  { key: 'done', label: t('checkout.steps.done'), icon: CHECKOUT_STAGE_PRESENTATION.done.icon },
])

const currentOrderItemCount = computed(() => {
  if (!currentOrder.value) return 0
  return currentOrder.value.items.reduce((sum, item) => sum + item.quantity, 0)
})

const projectedRemainingBalance = computed(() => {
  if (!currentOrder.value) return userStore.balance
  return userStore.balance - currentOrder.value.total
})

const canCoverPayment = computed(() => projectedRemainingBalance.value >= 0)

function stageStatus(key: string) {
  if (key === 'review') return 'done'
  if (key === 'verify') return orderStep.value === 'pin' || orderStep.value === 'error' ? 'active' : 'done'
  if (key === 'processing') return orderStep.value === 'processing' ? 'active' : orderStep.value === 'success' ? 'done' : 'idle'
  if (key === 'done') return orderStep.value === 'success' ? 'active' : 'idle'
  return 'idle'
}

function stageTone(key: string) {
  const presentation = CHECKOUT_STAGE_PRESENTATION[key] || CHECKOUT_STAGE_PRESENTATION.review
  const status = stageStatus(key)
  if (status === 'done') return key === 'review' ? 'success' : presentation.tone
  if (status === 'active') return presentation.tone
  return 'steel'
}

function stageFilled(key: string) {
  return stageStatus(key) !== 'idle'
}

onMounted(() => {
  buildOrderFromCart()
})

function buildOrderFromCart() {
  if (cartStore.isCartEmpty) {
    router.push('/menu')
    return
  }

  currentOrder.value = {
    id: '',
    userId: authStore.currentUser?.id ?? '',
    items: [...cartStore.items],
    subtotal: cartStore.subtotal,
    discounts: [...cartStore.discounts],
    tax: Math.round(cartStore.subtotal * 0.16),
    total: cartStore.total + Math.round(cartStore.subtotal * 0.16),
    paymentMethod: 'balance',
    status: 'pending',
    orderNumber: '',
    createdAt: new Date().toISOString(),
  }
}

async function onPaymentPinComplete(pin: string) {
  if (!currentOrder.value) return

  orderStep.value = 'processing'
  checkoutError.value = ''

  try {
    const verification = await $fetch<{ valid: boolean }>('/api/auth/verify-pin', {
      method: 'POST',
      body: {
        userId: authStore.currentUser!.id,
        pin,
      },
    })

    if (!verification.valid) {
      throw new Error('Invalid PIN')
    }

    if (userStore.balance < currentOrder.value.total) {
      checkoutError.value = t('payment.insufficientFunds')
      orderStep.value = 'error'
      return
    }

    const cart: import('shared/types/index').Cart = {
      items: cartStore.items,
      subtotal: cartStore.subtotal,
      discounts: cartStore.discounts,
      tax: Math.round(cartStore.subtotal * 0.16),
      total: cartStore.total + Math.round(cartStore.subtotal * 0.16),
      totalCalories: cartStore.totalCalories,
      totalProtein: cartStore.totalProtein,
      totalCarbs: cartStore.totalCarbs,
      totalFat: cartStore.totalFat,
    }

    const order = await orderStore.createOrder(authStore.currentUser!.id, cart)
    userStore.debitBalance(order.total)
    cartStore.clearCart()
    authStore.resetPinAttempts()
    kioskStore.heartbeat()
    orderStep.value = 'success'
  } catch {
    authStore.incrementPinAttempts()

    if (authStore.isLocked) {
      checkoutError.value = t('auth.pin.locked')
      orderStep.value = 'error'
      return
    }

    orderStep.value = 'pin'
    await nextTick()
    pinKeypadRef.value?.triggerError()
  }
}
</script>

<style scoped>
.checkout-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 100%;
}

.checkout-hero,
.checkout-progress,
.checkout-summary__amount,
.checkout-summary__balance,
.checkout-panel,
.checkout-loading {
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 28px;
  background: rgba(255, 251, 244, 0.95);
  box-shadow: var(--kiosk-shadow-soft);
}

.checkout-hero {
  display: flex;
  align-items: flex-end;
  gap: 16px;
  padding: 22px;
}

.checkout-hero__title {
  margin: 10px 0 0;
  font-family: var(--kiosk-display-font);
  font-size: clamp(2rem, 4vw, 3.4rem);
  line-height: 0.9;
  text-transform: uppercase;
}

.checkout-hero__text {
  margin: 10px 0 0;
  color: var(--kiosk-text-muted);
  font-size: 0.96rem;
  font-weight: 700;
}

.checkout-progress {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  padding: 16px;
}

.checkout-progress__chip {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: 58px;
  padding: 12px 14px;
  border-radius: 22px;
  border: 1px solid rgba(209, 197, 180, 0.8);
  background: rgba(255, 255, 255, 0.72);
  color: var(--kiosk-text-muted);
  font-size: 0.86rem;
  font-weight: 900;
}

.checkout-progress__chip--active {
  border-color: rgba(20, 110, 104, 0.26);
  background: rgba(20, 110, 104, 0.1);
  color: var(--kiosk-primary-strong);
}

.checkout-progress__chip--done {
  border-color: rgba(45, 159, 99, 0.26);
  background: rgba(45, 159, 99, 0.1);
  color: var(--kiosk-success);
}

.checkout-progress__spin {
  animation: spin 1s linear infinite;
}

.checkout-loading {
  padding: 24px;
}

.checkout-layout {
  --kiosk-side-width: 410px;
  flex: 1;
  align-items: stretch;
}

.checkout-summary,
.checkout-stage {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
}

.checkout-summary__amount,
.checkout-summary__balance,
.checkout-panel {
  padding: 20px;
}

.checkout-summary__label {
  display: block;
  color: var(--kiosk-text-subtle);
  font-size: 0.76rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.checkout-summary__value {
  display: block;
  margin-top: 8px;
  font-family: var(--kiosk-display-font);
  font-size: 2.6rem;
  line-height: 0.9;
  color: var(--kiosk-accent);
}

.checkout-summary__meta {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 12px;
  color: var(--kiosk-text-muted);
  font-size: 0.86rem;
  font-weight: 700;
}

.checkout-summary__balance-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: var(--kiosk-text);
  font-size: 0.94rem;
  font-weight: 800;
}

.checkout-summary__balance-row + .checkout-summary__balance-row {
  margin-top: 10px;
}

.checkout-summary__balance-row--danger {
  color: var(--kiosk-danger);
}

.checkout-summary__note {
  margin: 12px 0 0;
  color: var(--kiosk-text-muted);
  font-size: 0.9rem;
  font-weight: 700;
  line-height: 1.5;
}

.checkout-summary__note--danger {
  color: var(--kiosk-danger);
}

.checkout-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
  text-align: center;
}

.checkout-panel__header h2,
.checkout-panel--status h2 {
  margin: 10px 0 0;
  font-family: var(--kiosk-display-font);
  font-size: 2rem;
  line-height: 0.92;
  text-transform: uppercase;
  color: var(--kiosk-text);
}

.checkout-panel__header p,
.checkout-panel--status p {
  margin: 10px 0 0;
  max-width: 34rem;
  color: var(--kiosk-text-muted);
  font-size: 0.96rem;
  font-weight: 700;
  line-height: 1.5;
}

.checkout-panel__band {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  width: min(100%, 440px);
  padding: 16px 18px;
  border-radius: 24px;
  background: rgba(243, 235, 224, 0.8);
}

.checkout-panel__band span {
  color: var(--kiosk-text-muted);
  font-size: 0.84rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.checkout-panel__band strong {
  font-family: var(--kiosk-display-font);
  font-size: 1.7rem;
  line-height: 0.92;
  color: var(--kiosk-accent);
}

.checkout-panel__status-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 112px;
  height: 112px;
  border-radius: 34px;
}

.checkout-panel__status-icon--processing {
  background: rgba(229, 157, 79, 0.14);
}

.checkout-panel__status-icon--success {
  background: rgba(45, 159, 99, 0.14);
}

.checkout-panel__status-icon--error {
  background: rgba(216, 85, 64, 0.14);
}

.checkout-panel__spinner {
  animation: spin 1s linear infinite;
}

.checkout-panel__title--success {
  color: var(--kiosk-success);
}

.checkout-panel__title--danger {
  color: var(--kiosk-danger);
}

.checkout-panel__order-number {
  font-family: var(--kiosk-display-font);
  font-size: 1.7rem;
  line-height: 0.92;
  color: var(--kiosk-primary-strong);
}

.checkout-panel__actions {
  display: flex;
  gap: 12px;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

:global(html.layout-stack) .checkout-progress,
:global(html.viewport-phone) .checkout-progress,
:global(html.viewport-compact) .checkout-progress {
  grid-template-columns: 1fr;
}

:global(html.layout-stack) .checkout-hero,
:global(html.layout-stack) .checkout-summary__meta,
:global(html.layout-stack) .checkout-panel__band,
:global(html.layout-stack) .checkout-panel__actions,
:global(html.viewport-phone) .checkout-hero,
:global(html.viewport-phone) .checkout-summary__meta,
:global(html.viewport-phone) .checkout-panel__band,
:global(html.viewport-phone) .checkout-panel__actions,
:global(html.viewport-compact) .checkout-hero,
:global(html.viewport-compact) .checkout-summary__meta,
:global(html.viewport-compact) .checkout-panel__band,
:global(html.viewport-compact) .checkout-panel__actions {
  align-items: flex-start;
  flex-direction: column;
}
</style>
