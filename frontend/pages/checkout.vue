<template>
  <div class="checkout-page" @click="kioskStore.heartbeat()">
    <header class="checkout-header no-print">
      <button class="checkout-back" @click="router.push('/menu')">
        <el-icon :size="24"><ArrowLeft /></el-icon>
        <span>{{ t('common.back') }}</span>
      </button>
      <h1 class="checkout-title">{{ t('checkout.title') }}</h1>
      <div class="checkout-header-spacer" />
    </header>
    <el-steps class="checkout-steps no-print" :active="checkoutStepIndex" finish-status="success" align-center>
      <el-step :title="t('checkout.steps.review')" />
      <el-step :title="t('checkout.steps.verify')" />
      <el-step :title="t('checkout.steps.processing')" />
      <el-step :title="t('checkout.steps.done')" />
    </el-steps>

    <div class="checkout-loading" v-if="loading">
      <el-skeleton :rows="4" animated />
    </div>

    <template v-else-if="!authStore.isAuthenticated">
      <div class="checkout-guest">
        <p>{{ t('checkout.verifyFace') }}</p>
        <FaceScanInterface
          :state="faceState"
          @scanned="onFaceScanned"
          @cancel="router.push('/menu')"
        />
      </div>
    </template>

    <template v-else>
      <div class="checkout-content">
        <OrderSummary
          v-if="currentOrder && (orderStep === 'pin' || orderStep === 'error')"
          :order="currentOrder"
        />

        <div v-if="orderStep === 'pin'" class="checkout-pin animate-slide-in-up">
          <div class="pin-panel-heading">
            <span class="kiosk-chip kiosk-chip--primary">{{ t('checkout.steps.verify') }}</span>
            <h2 class="pin-heading">{{ t('checkout.verifyPin') }}</h2>
          </div>
          <PinKeypad
            ref="pinKeypadRef"
            :min-digits="4"
            :max-digits="6"
            :current-attempts="authStore.pinAttempts"
            :max-attempts="3"
            @complete="onPaymentPinComplete"
            @back="resetCheckout"
            @lockout="orderStep = 'error'"
          />
        </div>

        <div v-if="orderStep === 'processing'" class="checkout-processing animate-fade-in">
          <el-icon class="processing-spinner" :size="64" color="#1677ff"><Loading /></el-icon>
          <h2>{{ t('checkout.processing') }}</h2>
        </div>

        <div v-if="orderStep === 'success'" class="checkout-success animate-bounce-in">
          <el-icon :size="80" color="#07c160"><CircleCheck /></el-icon>
          <h2>{{ t('checkout.success') }}</h2>
          <p class="success-order-number">{{ t('checkout.orderNumber', { number: orderStore.orderNumber || 'N/A' }) }}</p>
          <p class="success-balance" v-if="userStore.profile">
            {{ t('checkout.remainingBalance', { balance: formatCurrency(userStore.balance) }) }}
          </p>
          <el-button type="primary" size="large" round @click="router.push('/confirmation')">
            {{ t('checkout.done') }}
          </el-button>
        </div>

        <div v-if="orderStep === 'error'" class="checkout-error animate-fade-in">
          <el-icon :size="64" color="#d9363e"><WarningFilled /></el-icon>
          <h2>{{ t('common.error') }}</h2>
          <p v-if="checkoutError" class="checkout-error-message">{{ checkoutError }}</p>
          <el-button size="large" @click="orderStep = 'pin'">{{ t('common.retry') }}</el-button>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, onMounted } from 'vue'
import { ArrowLeft, Loading, CircleCheck, WarningFilled } from '@element-plus/icons-vue'
import { useAuthStore } from '~/stores/auth.store'
import { useCartStore } from '~/stores/cart.store'
import { useOrderStore } from '~/stores/order.store'
import { useUserStore } from '~/stores/user.store'
import { useKioskStore } from '~/stores/kiosk.store'
import type { Order } from 'shared/types/index'
import { formatCurrency } from '~/utils/formatCurrency'
import { useI18n, useRouter, definePageMeta } from '#imports'

definePageMeta({
  middleware: 'auth',
})

const router = useRouter()
const authStore = useAuthStore()
const cartStore = useCartStore()
const orderStore = useOrderStore()
const userStore = useUserStore()
const kioskStore = useKioskStore()
const { t } = useI18n()

const loading = ref(false)
const faceState = ref<'scanning' | 'success' | 'no-match' | 'error'>('scanning')
const orderStep = ref<'pin' | 'processing' | 'success' | 'error' | null>(null)
const pinKeypadRef = ref<any>(null)
const currentOrder = ref<Order | null>(null)
const checkoutError = ref('')

const checkoutStepIndex = computed(() => {
  if (orderStep.value === 'success') return 4
  if (orderStep.value === 'processing') return 2
  if (orderStep.value === 'pin' || !authStore.isAuthenticated) return 1
  return 0
})

onMounted(() => {
  if (authStore.isAuthenticated) {
    buildOrderFromCart()
    orderStep.value = 'pin'
  }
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

async function onFaceScanned(userId: string) {
  if (!userId) {
    faceState.value = 'no-match'
    return
  }
  faceState.value = 'success'
  await userStore.fetchProfile(userId)
  await userStore.fetchBalance(userId)
  if (authStore.currentUser && userStore.profile && authStore.currentUser.id === userStore.profile.id) {
    buildOrderFromCart()
    orderStep.value = 'pin'
  } else {
    faceState.value = 'error'
  }
}

async function onPaymentPinComplete(pin: string) {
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

    if (userStore.balance < currentOrder.value!.total) {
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
      orderStep.value = 'error'
    } else {
      orderStep.value = 'pin'
      await nextTick()
      pinKeypadRef.value?.triggerError()
    }
  }
}

function resetCheckout() {
  orderStep.value = null
  currentOrder.value = null
  checkoutError.value = ''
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
  justify-content: space-between;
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
.checkout-back:hover { background: var(--kiosk-surface-soft); }
.checkout-title {
  font-size: 1.25rem;
  font-weight: 900;
  color: var(--kiosk-text);
  margin: 0;
}
.checkout-header-spacer {
  width: 100px;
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
.checkout-guest {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px;
}
.checkout-guest p {
  font-size: 1.2rem;
  color: var(--kiosk-text-muted);
  margin: 0 0 24px;
}
.checkout-content {
  flex: 1;
  overflow-y: auto;
  padding: 0 0 24px;
  max-width: 760px;
  margin: 0 auto;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.checkout-pin {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 22px;
  background: var(--kiosk-surface-strong);
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: var(--kiosk-radius-lg);
  box-shadow: var(--kiosk-shadow-soft);
}
.pin-panel-heading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.pin-heading {
  font-size: 1.24rem;
  font-weight: 900;
  color: var(--kiosk-text);
  margin: 0;
}
.checkout-processing {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 80px 20px;
  text-align: center;
  background: var(--kiosk-surface-strong);
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: var(--kiosk-radius-lg);
  box-shadow: var(--kiosk-shadow-soft);
}
.checkout-processing h2 {
  font-size: 1.3rem;
  color: var(--kiosk-text-muted);
  margin: 0;
}
.processing-spinner {
  animation: spin 1s linear infinite;
}
@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
.checkout-success {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 60px 20px;
  text-align: center;
  background: var(--kiosk-surface-strong);
  border: 1px solid rgba(7, 193, 96, 0.22);
  border-radius: var(--kiosk-radius-lg);
  box-shadow: var(--kiosk-shadow-soft);
}
.checkout-success h2 {
  font-size: 1.8rem;
  font-weight: 800;
  color: var(--kiosk-success);
  margin: 0;
}
.success-order-number {
  font-size: 1.5rem;
  font-weight: 900;
  color: var(--kiosk-primary-strong);
  margin: 0;
}
.success-balance {
  font-size: 1.1rem;
  color: var(--kiosk-text-muted);
  margin: 0;
}
.checkout-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 60px 20px;
  text-align: center;
  background: var(--kiosk-surface-strong);
  border: 1px solid rgba(217, 54, 62, 0.22);
  border-radius: var(--kiosk-radius-lg);
  box-shadow: var(--kiosk-shadow-soft);
}
.checkout-error h2 {
  font-size: 1.3rem;
  color: var(--kiosk-danger);
  margin: 0;
}
.checkout-error-message {
  margin: 0;
  color: var(--kiosk-text-muted);
  font-size: 1rem;
  text-align: center;
}

@media (max-width: 680px) {
  .checkout-header {
    align-items: stretch;
    flex-direction: column;
  }

  .checkout-header-spacer {
    display: none;
  }
}
</style>
