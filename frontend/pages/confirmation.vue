<template>
  <div class="confirmation-page" @click="kioskStore.heartbeat()">
    <div v-if="activeOrder && activeUser" class="confirmation-layout kiosk-split-layout kiosk-split-layout--side-first">
      <section class="confirmation-hero kiosk-split-side">
        <div class="confirmation-hero__status">
          <span class="kiosk-chip kiosk-chip--success">{{ t('checkout.steps.done') }}</span>
          <div class="confirmation-hero__badge">
            <KioskIcon name="check_circle" size="xl" tone="success" :filled="true" />
          </div>
          <h1>{{ t('checkout.success') }}</h1>
          <p class="confirmation-hero__order-number">
            {{ t('checkout.orderNumber', { number: activeOrder.orderNumber }) }}
          </p>
          <p class="confirmation-hero__copy">{{ t('checkout.remainingBalance', { balance: formatCurrency(displayBalance) }) }}</p>
        </div>

        <div class="confirmation-hero__stats">
          <article class="confirmation-stat">
            <span>{{ t('receipt.total') }}</span>
            <strong>{{ formatCurrency(activeOrder.total) }}</strong>
          </article>
          <article class="confirmation-stat confirmation-stat--teal">
            <span>{{ t('account.balance') }}</span>
            <strong>{{ formatCurrency(displayBalance) }}</strong>
          </article>
        </div>

        <div class="confirmation-hero__actions no-print">
          <KioskButton variant="primary" size="xlarge" icon="print" block @click="printReceipt">
            {{ t('checkout.printReceipt') }}
          </KioskButton>
          <KioskButton variant="secondary" size="large" icon="home" block @click="returnHome">
            {{ t('help.returnToHome') }}
          </KioskButton>
        </div>

        <div class="confirmation-hero__countdown">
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

      <section class="confirmation-detail kiosk-split-main">
        <article class="confirmation-receipt">
          <ReceiptView :order="activeOrder" :user="activeUser" />
        </article>

        <article class="confirmation-rating no-print">
          <div class="confirmation-rating__header">
            <KioskIcon name="favorite" size="md" tone="accent" :filled="true" />
            <div>
              <h2>{{ t('rating.title') }}</h2>
              <p>{{ t('rating.subtitle') }}</p>
            </div>
          </div>

          <el-rate
            v-model="rating"
            :max="5"
            :texts="rateTexts"
            show-text
            size="large"
            @change="onRateChange"
          />
          <p v-if="rated" class="confirmation-rating__thanks">{{ t('rating.thankYou') }}</p>
        </article>
      </section>
    </div>

    <div v-else class="confirmation-empty">
      <div class="confirmation-empty__badge">
        <KioskIcon name="receipt_long" size="xl" tone="steel" :filled="true" />
      </div>
      <h1>{{ t('confirmation.emptyTitle') }}</h1>
      <p>{{ t('confirmation.emptyBody') }}</p>
      <KioskButton variant="primary" size="large" icon="restaurant_menu" @click="router.push('/menu')">
        {{ t('cart.addMore') }}
      </KioskButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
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
  padding-bottom: 24px;
}

.confirmation-layout {
  --kiosk-side-width: 380px;
  align-items: start;
}

.confirmation-hero,
.confirmation-receipt,
.confirmation-rating,
.confirmation-empty {
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 30px;
  background: rgba(255, 251, 244, 0.95);
  box-shadow: var(--kiosk-shadow-soft);
}

.confirmation-hero {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 24px;
}

.confirmation-hero__status {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.confirmation-hero__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 110px;
  height: 110px;
  border-radius: 34px;
  background: rgba(45, 159, 99, 0.14);
}

.confirmation-hero h1 {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: clamp(2.2rem, 5vw, 3.8rem);
  line-height: 0.9;
  text-transform: uppercase;
  color: var(--kiosk-success);
}

.confirmation-hero__order-number {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.8rem;
  line-height: 0.92;
  color: var(--kiosk-primary-strong);
}

.confirmation-hero__copy {
  margin: 0;
  color: var(--kiosk-text-muted);
  font-size: 0.96rem;
  font-weight: 700;
  line-height: 1.5;
}

.confirmation-hero__stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.confirmation-stat {
  padding: 16px;
  border-radius: 24px;
  background: rgba(243, 235, 224, 0.82);
}

.confirmation-stat--teal {
  background: rgba(20, 110, 104, 0.12);
}

.confirmation-stat span,
.confirmation-stat strong {
  display: block;
}

.confirmation-stat span {
  color: var(--kiosk-text-subtle);
  font-size: 0.72rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.confirmation-stat strong {
  margin-top: 8px;
  font-family: var(--kiosk-display-font);
  font-size: 1.8rem;
  line-height: 0.92;
}

.confirmation-hero__actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.confirmation-hero__countdown {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding-top: 8px;
}

.confirmation-hero__countdown p {
  margin: 0;
  color: var(--kiosk-text-muted);
  font-size: 0.9rem;
  font-weight: 700;
}

.confirmation-detail {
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
  gap: 14px;
  padding: 22px;
}

.confirmation-rating__header {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.confirmation-rating__header h2,
.confirmation-rating__header p {
  margin: 0;
}

.confirmation-rating__header h2 {
  font-family: var(--kiosk-display-font);
  font-size: 1.6rem;
  line-height: 0.94;
  text-transform: uppercase;
  color: var(--kiosk-text);
}

.confirmation-rating__header p {
  margin-top: 8px;
  color: var(--kiosk-text-muted);
  font-size: 0.9rem;
  font-weight: 700;
}

.confirmation-rating__thanks {
  margin: 0;
  color: var(--kiosk-success);
  font-size: 0.94rem;
  font-weight: 800;
}

.confirmation-empty {
  width: min(100%, 460px);
  margin: auto;
  padding: 28px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  text-align: center;
}

.confirmation-empty__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100px;
  height: 100px;
  border-radius: 30px;
  background: rgba(243, 235, 224, 0.82);
}

.confirmation-empty h1,
.confirmation-empty p {
  margin: 0;
}

.confirmation-empty h1 {
  font-family: var(--kiosk-display-font);
  font-size: 2rem;
  line-height: 0.92;
  text-transform: uppercase;
}

.confirmation-empty p {
  color: var(--kiosk-text-muted);
  font-size: 0.96rem;
  font-weight: 700;
}

:global(html.layout-stack) .confirmation-hero__stats,
:global(html.viewport-phone) .confirmation-hero__stats,
:global(html.viewport-compact) .confirmation-hero__stats {
  grid-template-columns: 1fr;
}

:global(html.layout-stack) .confirmation-page,
:global(html.viewport-phone) .confirmation-page,
:global(html.viewport-compact) .confirmation-page {
  padding-bottom: 18px;
}
</style>
