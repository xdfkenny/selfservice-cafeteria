<template>
  <div class="checkout-page" @click="kioskStore.heartbeat()">
    <header class="checkout-header no-print">
      <button class="checkout-back" @click="router.push('/menu')">
        <el-icon :size="24"><ArrowLeft /></el-icon>
        <span>{{ t('common.back') }}</span>
      </button>
      <div class="checkout-header-copy">
        <h1 class="checkout-title">{{ t('checkout.title') }}</h1>
        <p class="checkout-subtitle">{{ t('checkout.reviewHint') }}</p>
      </div>
    </header>

    <el-steps class="checkout-steps no-print" :active="checkoutStepIndex" finish-status="success" align-center>
      <el-step :title="t('checkout.steps.review')" />
      <el-step :title="t('checkout.steps.verify')" />
      <el-step :title="t('checkout.steps.processing')" />
      <el-step :title="t('checkout.steps.done')" />
    </el-steps>

    <div class="checkout-loading" v-if="loading">
      <el-skeleton :rows="6" animated />
    </div>

    <div v-else-if="currentOrder" class="checkout-layout kiosk-split-layout kiosk-split-layout--side-first">
      <aside class="checkout-summary-lane kiosk-split-side kiosk-scroll-panel">
        <section class="payment-total-card">
          <span class="payment-total-label">{{ t('checkout.amountDue') }}</span>
          <strong class="payment-total-amount">{{ formatCurrency(currentOrder.total) }}</strong>
          <div class="payment-total-meta">
            <span>{{ t('cart.itemCount', { count: currentOrderItemCount }) }}</span>
            <span>{{ formatCurrency(currentOrder.subtotal) }} + {{ formatCurrency(currentOrder.tax) }}</span>
          </div>
        </section>

        <section class="payment-context-card">
          <div class="payment-context-row">
            <span>{{ t('payment.balance') }}</span>
            <strong>{{ formatCurrency(userStore.balance) }}</strong>
          </div>
          <div class="payment-context-row">
            <span>{{ t('checkout.projectedBalance') }}</span>
            <strong :class="{ 'payment-context-danger': !canCoverPayment }">
              {{ formatCurrency(projectedRemainingBalance) }}
            </strong>
          </div>
          <p class="payment-context-note" :class="{ 'payment-context-danger': !canCoverPayment }">
            {{ canCoverPayment ? t('checkout.verifyHint') : t('payment.insufficientFunds') }}
          </p>
        </section>

        <OrderSummary :order="currentOrder" />
      </aside>

      <section class="checkout-action-lane kiosk-split-main">
        <div v-if="orderStep === 'pin'" class="checkout-panel checkout-panel--pin animate-slide-in-up">
          <div class="panel-heading">
            <span class="kiosk-chip kiosk-chip--primary">{{ t('checkout.steps.verify') }}</span>
            <h2 class="panel-title">{{ t('checkout.verifyPin') }}</h2>
            <p class="panel-copy">{{ t('checkout.verifyHint') }}</p>
          </div>

          <div class="panel-payment-band">
            <span class="panel-payment-band__label">{{ t('checkout.amountDue') }}</span>
            <span class="panel-payment-band__amount">{{ formatCurrency(currentOrder.total) }}</span>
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

        <div v-else-if="orderStep === 'processing'" class="checkout-panel checkout-panel--processing animate-fade-in">
          <el-icon class="processing-spinner" :size="64" color="#1677ff"><Loading /></el-icon>
          <h2 class="panel-title">{{ t('checkout.processing') }}</h2>
          <p class="panel-copy">{{ t('checkout.processingHint', { amount: formatCurrency(currentOrder.total) }) }}</p>
          <div class="panel-payment-band">
            <span class="panel-payment-band__label">{{ t('checkout.amountDue') }}</span>
            <span class="panel-payment-band__amount">{{ formatCurrency(currentOrder.total) }}</span>
          </div>
        </div>

        <div v-else-if="orderStep === 'success'" class="checkout-panel checkout-panel--success animate-fade-in">
          <el-icon :size="72" color="#07c160"><CircleCheck /></el-icon>
          <h2 class="panel-title panel-title--success">{{ t('checkout.success') }}</h2>
          <p class="success-order-number">{{ t('checkout.orderNumber', { number: orderStore.orderNumber || 'N/A' }) }}</p>
          <p class="panel-copy">{{ t('checkout.remainingBalance', { balance: formatCurrency(userStore.balance) }) }}</p>
          <div class="panel-actions">
            <el-button type="primary" size="large" round @click="router.push('/confirmation')">
              {{ t('checkout.done') }}
            </el-button>
          </div>
        </div>

        <div v-else-if="orderStep === 'error'" class="checkout-panel checkout-panel--error animate-fade-in">
          <el-icon :size="64" color="#d9363e"><WarningFilled /></el-icon>
          <h2 class="panel-title panel-title--danger">{{ t('common.error') }}</h2>
          <p class="panel-copy">{{ checkoutError || t('checkout.retryHint') }}</p>
          <div class="panel-actions">
            <el-button size="large" @click="router.push('/menu')">
              {{ t('cart.addMore') }}
            </el-button>
            <el-button type="primary" size="large" @click="orderStep = 'pin'">
              {{ t('common.retry') }}
            </el-button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { ArrowLeft, CircleCheck, Loading, WarningFilled } from '@element-plus/icons-vue'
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

const checkoutStepIndex = computed(() => {
  if (orderStep.value === 'success') return 3
  if (orderStep.value === 'processing') return 2
  if (orderStep.value === 'pin' || orderStep.value === 'error') return 1
  return 0
})

const currentOrderItemCount = computed(() => {
  if (!currentOrder.value) return 0
  return currentOrder.value.items.reduce((sum, item) => sum + item.quantity, 0)
})

const projectedRemainingBalance = computed(() => {
  if (!currentOrder.value) return userStore.balance
  return userStore.balance - currentOrder.value.total
})

const canCoverPayment = computed(() => {
  return projectedRemainingBalance.value >= 0
})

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
  height: 100%;
  gap: 14px;
}

.checkout-header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 18px;
  background: var(--kiosk-surface);
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: var(--kiosk-radius-lg);
  box-shadow: var(--kiosk-shadow-soft);
  flex-shrink: 0;
}

.checkout-back {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  border: 1px solid var(--kiosk-border);
  background: #fff;
  color: var(--kiosk-text-muted);
  font-size: 1rem;
  font-weight: 800;
  cursor: pointer;
  padding: 8px 14px;
  border-radius: 14px;
}

.checkout-back:hover {
  background: var(--kiosk-surface-soft);
}

.checkout-header-copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.checkout-title {
  font-size: 1.25rem;
  font-weight: 900;
  color: var(--kiosk-text);
  margin: 0;
}

.checkout-subtitle {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

.checkout-steps {
  flex-shrink: 0;
  padding: 14px 18px;
  background: var(--kiosk-surface);
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: var(--kiosk-radius-lg);
  box-shadow: var(--kiosk-shadow-soft);
}

.checkout-loading {
  padding: 40px;
}

.checkout-layout {
  --kiosk-side-width: 420px;
  flex: 1;
  align-items: stretch;
}

.checkout-summary-lane,
.checkout-action-lane {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
}

.checkout-summary-lane {
  padding-bottom: 20px;
}

.payment-total-card,
.payment-context-card,
.checkout-panel {
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: var(--kiosk-radius-lg);
  background: var(--kiosk-surface-strong);
  box-shadow: var(--kiosk-shadow-soft);
}

.payment-total-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 22px;
  background: linear-gradient(180deg, rgba(22, 119, 255, 0.08) 0%, #ffffff 100%);
}

.payment-total-label {
  font-size: 0.82rem;
  font-weight: 800;
  text-transform: uppercase;
  color: var(--kiosk-text-muted);
}

.payment-total-amount {
  font-size: 2.25rem;
  font-weight: 900;
  color: var(--kiosk-primary-strong);
  line-height: 1;
}

.payment-total-meta {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

.payment-context-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px;
}

.payment-context-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 0.98rem;
  font-weight: 800;
  color: var(--kiosk-text);
}

.payment-context-note {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

.payment-context-danger {
  color: var(--kiosk-danger);
}

.checkout-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
  padding: 28px;
  text-align: center;
}

.panel-heading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.panel-title {
  margin: 0;
  font-size: 1.45rem;
  font-weight: 900;
  color: var(--kiosk-text);
}

.panel-title--success {
  color: var(--kiosk-success);
}

.panel-title--danger {
  color: var(--kiosk-danger);
}

.panel-copy {
  margin: 0;
  max-width: 420px;
  font-size: 0.98rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
  line-height: 1.5;
}

.panel-payment-band {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  width: min(100%, 420px);
  padding: 14px 16px;
  border: 1px solid rgba(216, 226, 238, 0.94);
  border-radius: 16px;
  background: var(--kiosk-surface-soft);
}

.panel-payment-band__label {
  font-size: 0.88rem;
  font-weight: 800;
  color: var(--kiosk-text-muted);
}

.panel-payment-band__amount {
  font-size: 1.2rem;
  font-weight: 900;
  color: var(--kiosk-primary-strong);
}

.processing-spinner {
  animation: spin 1s linear infinite;
}

.success-order-number {
  margin: 0;
  font-size: 1.4rem;
  font-weight: 900;
  color: var(--kiosk-primary-strong);
}

.panel-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: center;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

:global(html.layout-stack) .checkout-header {
  align-items: flex-start;
  flex-direction: column;
}

:global(html.layout-stack) .payment-total-meta,
:global(html.layout-stack) .panel-payment-band,
:global(html.layout-stack) .panel-actions {
  align-items: flex-start;
  flex-direction: column;
}

:global(html.layout-stack) .panel-actions :deep(.el-button) {
  width: 100%;
}

:global(html.viewport-compact) .checkout-header {
  align-items: flex-start;
  flex-direction: column;
}

:global(html.viewport-compact) .payment-total-meta,
:global(html.viewport-compact) .panel-payment-band,
:global(html.viewport-compact) .panel-actions {
  align-items: flex-start;
  flex-direction: column;
}

:global(html.viewport-compact) .panel-actions :deep(.el-button) {
  width: 100%;
}
</style>
