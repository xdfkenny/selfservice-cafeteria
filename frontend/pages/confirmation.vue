<template>
  <div class="confirmation-page">
    <div class="confetti-trigger" ref="confettiRef" />

    <div class="confirmation-content" v-if="orderStore.currentOrder">
      <div class="confirmation-hero animate-bounce-in">
        <el-icon :size="96" color="#48bb78"><CircleCheck /></el-icon>
        <h1 class="confirmation-heading">{{ t('checkout.success') }}</h1>
        <p class="confirmation-order-number">
          {{ t('checkout.orderNumber', { number: orderStore.orderNumber }) }}
        </p>
      </div>

      <div class="confirmation-receipt">
        <ReceiptView
          :order="orderStore.currentOrder"
          :user="authStore.currentUser!"
        />
      </div>

      <div class="confirmation-rating">
        <h3 class="rating-heading">{{ t('rating.title') }}</h3>
        <p class="rating-subtitle">{{ t('rating.subtitle') }}</p>
        <el-rate
          v-model="rating"
          :max="5"
          :texts="rateTexts"
          show-text
          size="large"
          @change="onRateChange"
        />
        <p v-if="rated" class="rating-thanks animate-fade-in">{{ t('rating.thankYou') }}</p>
      </div>

      <div class="confirmation-actions no-print">
        <el-button type="primary" size="large" round @click="printReceipt">
          <el-icon><Printer /></el-icon>
          {{ t('checkout.printReceipt') }}
        </el-button>
      </div>

      <div class="confirmation-auto-return">
        <CountdownTimer
          :seconds="15"
          :warning-threshold="5"
          :critical-threshold="3"
          @expired="autoReturn"
          @tick="(s: number) => countdown = s"
        />
        <p>{{ t('checkout.autoReturn', { seconds: countdown }) }}</p>
      </div>
    </div>

    <div v-else class="confirmation-empty">
      <el-icon :size="72" color="#a0aec0"><CircleCheck /></el-icon>
      <h1>{{ t('confirmation.emptyTitle') }}</h1>
      <p>{{ t('confirmation.emptyBody') }}</p>
      <el-button type="primary" size="large" round @click="router.push('/menu')">
        {{ t('cart.addMore') }}
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { CircleCheck, Printer } from '@element-plus/icons-vue'
import { useAuthStore } from '~/stores/auth.store'
import { useOrderStore } from '~/stores/order.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useI18n, useRouter, useRoute } from '#imports'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const orderStore = useOrderStore()
const kioskStore = useKioskStore()
const { t } = useI18n()

const rating = ref(0)
const rated = ref(false)
const countdown = ref(15)
const confettiRef = ref<HTMLElement | null>(null)

const rateTexts = ['1', '2', '3', '4', '5']

async function onRateChange(val: number) {
  if (val > 0 && orderStore.currentOrder) {
    await orderStore.rateOrder(orderStore.currentOrder.id, val)
    rated.value = true
  }
}

function autoReturn() {
  kioskStore.resetIdleTimer()
  router.push('/')
}

function printReceipt() {
  window.print()
}

onMounted(async () => {
  kioskStore.heartbeat()

  if (!orderStore.currentOrder) {
    const orderId = route.query.orderId as string
    if (orderId) {
      await orderStore.trackOrder(orderId)
    }
  }

  try {
    const confetti = await import('canvas-confetti')
    const instance = confetti.default
    instance({
      particleCount: 120,
      spread: 80,
      origin: { y: 0.6 },
      colors: ['#1a365d', '#48bb78', '#ed8936', '#e53e3e', '#f6e05e'],
    })
    setTimeout(() => {
      instance({
        particleCount: 60,
        spread: 120,
        origin: { y: 0.4, x: 0.3 },
      })
    }, 300)
    setTimeout(() => {
      instance({
        particleCount: 60,
        spread: 120,
        origin: { y: 0.4, x: 0.7 },
      })
    }, 600)
  } catch {
  }
})
</script>

<style scoped>
.confirmation-page {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24px 16px;
  background: #f7fafc;
}
.confetti-trigger {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
}
.confirmation-content {
  max-width: 500px;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24px;
  z-index: 1;
}
.confirmation-hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 40px 20px 20px;
  text-align: center;
}
.confirmation-heading {
  font-size: 2rem;
  font-weight: 800;
  color: #48bb78;
  margin: 0;
}
.confirmation-order-number {
  font-size: 1.4rem;
  font-weight: 700;
  color: #1a365d;
  margin: 0;
  letter-spacing: 2px;
}
.confirmation-receipt {
  width: 100%;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 2px 16px rgba(0, 0, 0, 0.08);
  overflow: hidden;
}
.confirmation-rating {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 24px;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  width: 100%;
}
.rating-heading {
  font-size: 1.1rem;
  font-weight: 700;
  color: #2d3748;
  margin: 0;
}
.rating-subtitle {
  font-size: 0.9rem;
  color: #718096;
  margin: 0;
}
.rating-thanks {
  font-size: 0.95rem;
  color: #48bb78;
  font-weight: 600;
  margin: 0;
}
.confirmation-actions {
  display: flex;
  gap: 16px;
  width: 100%;
  justify-content: center;
}
.confirmation-auto-return {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 20px;
  color: #718096;
}
.confirmation-auto-return p {
  font-size: 0.9rem;
  margin: 0;
}
.confirmation-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 60vh;
  text-align: center;
  color: #718096;
}
.confirmation-empty h1 {
  margin: 0;
  color: #2d3748;
  font-size: 1.5rem;
}
.confirmation-empty p {
  margin: 0 0 8px;
  max-width: 320px;
  font-size: 1rem;
}
</style>
