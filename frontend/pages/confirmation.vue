<template>
  <div class="confirmation-page" @click="kioskStore.heartbeat()">
    <div v-if="activeOrder && activeUser" class="confirmation-layout kiosk-split-layout kiosk-split-layout--side-first">
      <section class="confirmation-status-panel kiosk-split-side">
        <div class="confirmation-status-copy">
          <span class="kiosk-chip kiosk-chip--success">{{ t('checkout.steps.done') }}</span>
          <el-icon :size="84" color="var(--kiosk-success)"><CircleCheck /></el-icon>
          <h1 class="confirmation-heading">{{ t('checkout.success') }}</h1>
          <p class="confirmation-order-number">
            {{ t('checkout.orderNumber', { number: activeOrder.orderNumber }) }}
          </p>
        </div>

        <div class="confirmation-summary-grid">
          <div class="confirmation-summary-card">
            <span class="confirmation-summary-label">{{ t('receipt.total') }}</span>
            <strong class="confirmation-summary-value">{{ formatCurrency(activeOrder.total) }}</strong>
          </div>
          <div class="confirmation-summary-card">
            <span class="confirmation-summary-label">{{ t('account.balance') }}</span>
            <strong class="confirmation-summary-value confirmation-summary-value--primary">
              {{ formatCurrency(displayBalance) }}
            </strong>
          </div>
        </div>

        <div class="confirmation-actions no-print">
          <el-button type="primary" size="large" round @click="printReceipt">
            <el-icon><Printer /></el-icon>
            {{ t('checkout.printReceipt') }}
          </el-button>
          <el-button size="large" round @click="returnHome">
            {{ t('help.returnToHome') }}
          </el-button>
        </div>

        <div class="confirmation-auto-return">
          <CountdownTimer
            :seconds="15"
            :warning-threshold="5"
            :critical-threshold="3"
            @expired="returnHome"
            @tick="(seconds: number) => countdown = seconds"
          />
          <p>{{ t('checkout.autoReturn', { seconds: countdown }) }}</p>
        </div>
      </section>

      <section class="confirmation-detail-lane kiosk-split-main">
        <div class="confirmation-receipt">
          <ReceiptView :order="activeOrder" :user="activeUser" />
        </div>

        <div class="confirmation-rating">
          <h2 class="rating-heading">{{ t('rating.title') }}</h2>
          <p class="rating-subtitle">{{ t('rating.subtitle') }}</p>
          <el-rate
            v-model="rating"
            :max="5"
            :texts="rateTexts"
            show-text
            size="large"
            @change="onRateChange"
          />
          <p v-if="rated" class="rating-thanks">{{ t('rating.thankYou') }}</p>
        </div>
      </section>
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
import { computed, ref } from 'vue'
import { CircleCheck, Printer } from '@element-plus/icons-vue'
import type { User } from 'shared/types/index'
import { useAuthStore } from '~/stores/auth.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useOrderStore } from '~/stores/order.store'
import { useUserStore } from '~/stores/user.store'
import { formatCurrency } from '~/utils/formatCurrency'
import { useI18n, useRoute, useRouter } from '#imports'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const kioskStore = useKioskStore()
const orderStore = useOrderStore()
const userStore = useUserStore()
const { t } = useI18n()

const rating = ref(0)
const rated = ref(false)
const countdown = ref(15)
const receiptUser = ref<User | null>(null)

const rateTexts = ['1', '2', '3', '4', '5']

const activeOrder = computed(() => orderStore.currentOrder)
const activeUser = computed(() => {
  const order = activeOrder.value
  if (!order) return null
  if (userStore.profile?.id === order.userId) return userStore.profile
  if (authStore.currentUser?.id === order.userId) return authStore.currentUser
  return receiptUser.value
})

const displayBalance = computed(() => {
  const order = activeOrder.value
  if (!order) return 0
  if (userStore.profile?.id === order.userId) return userStore.balance
  return activeUser.value?.balance ?? 0
})

async function onRateChange(value: number) {
  if (value > 0 && activeOrder.value) {
    await orderStore.rateOrder(activeOrder.value.id, value)
    rated.value = true
  }
}

function syncRating() {
  rating.value = activeOrder.value?.rated ?? 0
  rated.value = rating.value > 0
}

async function ensureReceiptUser(userId: string) {
  if (userStore.profile?.id === userId) {
    receiptUser.value = userStore.profile
    return
  }

  if (authStore.currentUser?.id === userId) {
    receiptUser.value = authStore.currentUser
    return
  }

  receiptUser.value = await $fetch<User>('/api/user/profile', {
    query: { userId },
  }).catch(() => null)
}

async function hydrateConfirmation() {
  const orderId = Array.isArray(route.query.orderId) ? route.query.orderId[0] : route.query.orderId

  if (!activeOrder.value && typeof orderId === 'string' && orderId) {
    await orderStore.fetchOrder(orderId)
  }

  if (activeOrder.value) {
    await ensureReceiptUser(activeOrder.value.userId)
    syncRating()
  }
}

function printReceipt() {
  window.print()
}

function returnHome() {
  kioskStore.resetIdleTimer()
  orderStore.clearCurrentOrder()
  router.push('/')
}

await hydrateConfirmation()
</script>

<style scoped>
.confirmation-page {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  padding: 16px 0 24px;
}

.confirmation-layout {
  --kiosk-side-width: 360px;
  align-items: start;
}

.confirmation-status-panel,
.confirmation-receipt,
.confirmation-rating,
.confirmation-empty {
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: var(--kiosk-radius-lg);
  background: var(--kiosk-surface-strong);
  box-shadow: var(--kiosk-shadow-soft);
}

.confirmation-status-panel {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 24px;
}

.confirmation-status-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
}

.confirmation-heading {
  margin: 0;
  font-size: 2rem;
  font-weight: 900;
  color: var(--kiosk-success);
  line-height: 1.05;
}

.confirmation-order-number {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 900;
  color: var(--kiosk-primary-strong);
}

.confirmation-summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 12px;
}

.confirmation-summary-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 16px;
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: 16px;
  background: var(--kiosk-surface-soft);
}

.confirmation-summary-label {
  font-size: 0.8rem;
  font-weight: 800;
  color: var(--kiosk-text-muted);
  text-transform: uppercase;
}

.confirmation-summary-value {
  font-size: 1.45rem;
  font-weight: 900;
  color: var(--kiosk-text);
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.confirmation-summary-value--primary {
  color: var(--kiosk-primary-strong);
}

.confirmation-detail-lane {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.confirmation-receipt {
  overflow: hidden;
}

.confirmation-rating {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 24px;
  text-align: center;
}

.rating-heading {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 900;
  color: var(--kiosk-text);
}

.rating-subtitle {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

.rating-thanks {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 800;
  color: var(--kiosk-success);
}

.confirmation-actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.confirmation-auto-return {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 6px;
  color: var(--kiosk-text-muted);
}

.confirmation-auto-return p {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 700;
}

.confirmation-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 60vh;
  width: min(100%, 440px);
  margin: 0 auto;
  padding: 32px;
  text-align: center;
  color: var(--kiosk-text-muted);
}

.confirmation-empty h1 {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 900;
  color: var(--kiosk-text);
}

.confirmation-empty p {
  margin: 0 0 8px;
  max-width: 320px;
  font-size: 1rem;
  font-weight: 600;
}

:global(html.layout-stack) .confirmation-page {
  padding: 12px 0 20px;
}

:global(html.layout-stack) .confirmation-status-panel,
:global(html.layout-stack) .confirmation-rating {
  padding: 20px;
}

:global(html.layout-stack) .confirmation-heading {
  font-size: 1.75rem;
}

:global(html.layout-stack) .confirmation-order-number {
  font-size: 1.05rem;
  overflow-wrap: anywhere;
}

:global(html.layout-stack) .confirmation-summary-grid {
  grid-template-columns: 1fr;
}

:global(html.layout-stack) .confirmation-actions :deep(.el-button) {
  width: 100%;
}

:global(html.layout-stack) .confirmation-empty {
  width: 100%;
  min-height: auto;
  padding: 24px 20px;
}
</style>
