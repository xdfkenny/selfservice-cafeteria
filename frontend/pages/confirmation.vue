<template>
  <div class="confirmation-page">
    <div class="confetti-trigger" ref="confettiRef" />

    <div class="confirmation-content" v-if="orderStore.currentOrder">
      <div class="confirmation-hero animate-bounce-in">
        <el-icon :size="96" color="var(--kiosk-success)"><CircleCheck /></el-icon>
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
      <el-icon :size="72" color="var(--kiosk-text-muted)"><CircleCheck /></el-icon>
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
      colors: ['#1677ff', '#07c160', '#fa8c16', '#d9363e', '#8bbcff'],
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
  background: var(--kiosk-page-bg);
}
.confetti-trigger {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
}
.confirmation-content {
  max-width: 560px;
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
  padding: 36px 20px 18px;
  text-align: center;
}

.confirmation-heading {
  font-size: 2rem;
  font-weight: 900;
  color: var(--kiosk-success);
  margin: 0;
  line-height: 1.1;
}

.confirmation-order-number {
  font-size: 1.4rem;
  font-weight: 900;
  color: var(--kiosk-primary-strong);
  margin: 0;
  letter-spacing: 0;
}

.confirmation-receipt {
  width: 100%;
  background: var(--kiosk-surface-strong);
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: var(--kiosk-radius-lg);
  box-shadow: var(--kiosk-shadow);
  overflow: hidden;
}

.confirmation-rating {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 24px;
  background: var(--kiosk-surface-strong);
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: var(--kiosk-radius-lg);
  box-shadow: var(--kiosk-shadow-soft);
  width: 100%;
}

.rating-heading {
  font-size: 1.1rem;
  font-weight: 900;
  color: var(--kiosk-text);
  margin: 0;
}

.rating-subtitle {
  font-size: 0.9rem;
  color: var(--kiosk-text-muted);
  font-weight: 600;
  margin: 0;
}

.rating-thanks {
  font-size: 0.95rem;
  color: var(--kiosk-success);
  font-weight: 800;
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
  color: var(--kiosk-text-muted);
}

.confirmation-auto-return p {
  font-size: 0.9rem;
  font-weight: 700;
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
  color: var(--kiosk-text-muted);
  background: var(--kiosk-surface-strong);
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: var(--kiosk-radius-lg);
  box-shadow: var(--kiosk-shadow-soft);
  padding: 32px;
  width: min(100%, 440px);
}

.confirmation-empty h1 {
  margin: 0;
  color: var(--kiosk-text);
  font-size: 1.5rem;
  font-weight: 900;
}

.confirmation-empty p {
  margin: 0 0 8px;
  max-width: 320px;
  font-size: 1rem;
  font-weight: 600;
}
</style>
