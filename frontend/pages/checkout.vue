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
        <OrderSummary v-if="currentOrder" :order="currentOrder" />

        <div v-if="orderStep === 'pin'" class="checkout-pin animate-slide-in-up">
          <h2 class="pin-heading">{{ t('checkout.verifyPin') }}</h2>
          <PinKeypad
            ref="pinKeypadRef"
            :max-digits="6"
            :current-attempts="authStore.pinAttempts"
            :max-attempts="3"
            @complete="onPaymentPinComplete"
            @back="resetCheckout"
            @lockout="orderStep = 'error'"
          />
        </div>

        <div v-if="orderStep === 'processing'" class="checkout-processing animate-fade-in">
          <el-icon class="processing-spinner" :size="64" color="#1a365d"><Loading /></el-icon>
          <h2>{{ t('checkout.processing') }}</h2>
        </div>

        <div v-if="orderStep === 'success'" class="checkout-success animate-bounce-in">
          <el-icon :size="80" color="#48bb78"><CircleCheck /></el-icon>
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
          <el-icon :size="64" color="#e53e3e"><WarningFilled /></el-icon>
          <h2>{{ t('common.error') }}</h2>
          <el-button size="large" @click="orderStep = 'pin'">{{ t('common.retry') }}</el-button>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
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
  try {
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
    await orderStore.createOrder(authStore.currentUser!.id, cart)
    cartStore.clearCart()
    kioskStore.heartbeat()
    orderStep.value = 'success'
  } catch {
    orderStep.value = 'error'
  }
}

function resetCheckout() {
  orderStep.value = null
  currentOrder.value = null
}
</script>

<style scoped>
.checkout-page {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.checkout-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 24px;
  background: #fff;
  border-bottom: 1px solid #e2e8f0;
  flex-shrink: 0;
}
.checkout-back {
  display: flex;
  align-items: center;
  gap: 8px;
  border: none;
  background: transparent;
  color: #4a5568;
  font-size: 1rem;
  cursor: pointer;
  padding: 8px 12px;
  border-radius: 8px;
}
.checkout-back:hover { background: #f7fafc; }
.checkout-title {
  font-size: 1.25rem;
  font-weight: 700;
  color: #2d3748;
  margin: 0;
}
.checkout-header-spacer {
  width: 100px;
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
  color: #4a5568;
  margin: 0 0 24px;
}
.checkout-content {
  flex: 1;
  overflow-y: auto;
  padding: 24px 16px;
  max-width: 600px;
  margin: 0 auto;
  width: 100%;
}
.checkout-pin {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  margin-top: 24px;
  padding: 24px;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.08);
}
.pin-heading {
  font-size: 1.2rem;
  font-weight: 700;
  color: #2d3748;
  margin: 0;
}
.checkout-processing {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 80px 20px;
  text-align: center;
}
.checkout-processing h2 {
  font-size: 1.3rem;
  color: #4a5568;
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
}
.checkout-success h2 {
  font-size: 1.8rem;
  font-weight: 800;
  color: #48bb78;
  margin: 0;
}
.success-order-number {
  font-size: 1.5rem;
  font-weight: 700;
  color: #1a365d;
  margin: 0;
}
.success-balance {
  font-size: 1.1rem;
  color: #718096;
  margin: 0;
}
.checkout-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 60px 20px;
  text-align: center;
}
.checkout-error h2 {
  font-size: 1.3rem;
  color: #e53e3e;
  margin: 0;
}
</style>
