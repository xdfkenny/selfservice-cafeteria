<template>
  <main class="confirmation-screen kiosk-hardware-shell" @click="kioskStore.heartbeat()">
    <section v-if="activeOrder" class="confirmation-screen__content">
      <!-- Order Number Panel (40%) -->
      <div class="confirmation-screen__number-panel">
        <div class="confirmation-screen__success-container">
          <div class="confirmation-screen__success-mark animate-success-pop">
            <KioskIcon name="check_circle" size="xl" tone="success" :filled="true" />
          </div>
          <div aria-hidden="true" class="confirmation-screen__confetti">
            <span class="confetti-piece" style="--hue: 140; --fall-distance: 80px; --spin: 180deg; --delay: 0.1s" />
            <span class="confetti-piece" style="--hue: 200; --fall-distance: 100px; --spin: 240deg; --delay: 0.2s" />
            <span class="confetti-piece" style="--hue: 50; --fall-distance: 70px; --spin: 300deg; --delay: 0.15s" />
            <span class="confetti-piece" style="--hue: 340; --fall-distance: 90px; --spin: 200deg; --delay: 0.25s" />
            <span class="confetti-piece" style="--hue: 170; --fall-distance: 110px; --spin: 160deg; --delay: 0.3s" />
            <span class="confetti-piece" style="--hue: 30; --fall-distance: 85px; --spin: 280deg; --delay: 0.12s" />
          </div>
        </div>

        <span class="confirmation-screen__eyebrow">{{ t('success.title') }}</span>
        <h1 class="animate-number-pop">{{ orderNumber }}</h1>
        <p>{{ t('success.subtitle') }}</p>

        <!-- Order Status Visualization -->
        <div class="confirmation-screen__status kiosk-status-rail">
          <div class="kiosk-status-step is-done">
            <span class="kiosk-status-dot" />
            <span>{{ t('status.received') }}</span>
          </div>
          <div class="kiosk-status-step is-active">
            <span class="kiosk-status-dot" />
            <span>{{ t('status.preparing') }}</span>
          </div>
          <div class="kiosk-status-step">
            <span class="kiosk-status-dot" />
            <span>{{ t('status.ready') }}</span>
          </div>
        </div>

        <!-- Queue Position -->
        <div v-if="queuePosition" class="confirmation-screen__queue">
          <KioskIcon name="schedule" size="sm" tone="primary" />
          <span>{{ queuePosition }}</span>
        </div>
      </div>

      <!-- Details Panel -->
      <aside class="confirmation-screen__details stagger-children-fast">
        <!-- Pickup Info -->
        <section class="confirmation-card confirmation-card--pickup">
          <KioskIcon name="storefront" size="lg" tone="primary" :filled="true" />
          <div>
            <span>{{ t('pickup.title') }}</span>
            <strong>{{ pickupLocation }}</strong>
            <p>{{ estimatedTime }}</p>
          </div>
        </section>

        <!-- QR Code -->
        <section class="confirmation-card">
          <div class="confirmation-card__qr">
            <ClientOnly>
              <QrcodeVue :value="receiptUrl" :size="132" level="M" />
            </ClientOnly>
          </div>
          <div>
            <span>{{ t('receipt.scanQr') }}</span>
            <strong>{{ t('checkout.receipt') }}</strong>
            <p>{{ paymentDetail }}</p>
          </div>
        </section>

        <!-- Receipt Actions -->
        <section class="confirmation-screen__receipt-actions">
          <button type="button" class="confirmation-screen__receipt-button">
            <KioskIcon name="print" size="md" tone="steel" />
            <span>{{ t('checkout.printReceipt') }}</span>
          </button>
          <button type="button" class="confirmation-screen__receipt-button">
            <KioskIcon name="mail" size="md" tone="primary" />
            <span>{{ t('checkout.emailReceipt') }}</span>
          </button>
          <button type="button" class="confirmation-screen__receipt-button">
            <KioskIcon name="close" size="md" tone="muted" />
            <span>{{ t('common.noReceipt') }}</span>
          </button>
        </section>

        <!-- Survey Prompt -->
        <section v-if="showSurvey" class="confirmation-card confirmation-card--survey">
          <KioskIcon name="star" size="lg" tone="warning" :filled="true" />
          <div>
            <span>{{ t('survey.title') }}</span>
            <strong>{{ t('survey.question') }}</strong>
            <div class="confirmation-screen__rating">
              <button
                v-for="star in 5"
                :key="star"
                type="button"
                class="confirmation-screen__star"
                :class="{ 'is-filled': star <= rating }"
                @click="setRating(star)"
              >
                <KioskIcon name="star" size="md" :filled="star <= rating" />
              </button>
            </div>
          </div>
        </section>

        <!-- Return Home -->
        <footer class="confirmation-screen__footer">
          <KioskButton variant="primary" size="xlarge" icon="home" @click="returnHome">
            {{ t('success.finish') }}
          </KioskButton>
          <p>{{ t('success.autoReturn', { seconds: countdown }) }}</p>
        </footer>
      </aside>
    </section>

    <!-- Empty State -->
    <section v-else class="confirmation-screen__empty">
      <div class="confirmation-screen__empty-icon">
        <KioskIcon name="receipt_long" size="xl" tone="steel" :filled="true" />
      </div>
      <h2>{{ t('confirmation.emptyTitle') }}</h2>
      <p>{{ t('confirmation.emptyBody') }}</p>
      <KioskButton variant="primary" size="large" icon="restaurant_menu" @click="router.push('/menu')">
        {{ t('cart.addMore') }}
      </KioskButton>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import QrcodeVue from 'qrcode.vue'
import type { User } from 'shared/types/index'
import { useAuthStore } from '~/stores/auth.store'
import { useCartStore } from '~/stores/cart.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useOrderStore } from '~/stores/order.store'
import { useUserStore } from '~/stores/user.store'
import { formatCurrency } from '~/utils/formatCurrency'
import { useI18n, useRequestURL, useRoute, useRouter } from '#imports'

const router = useRouter()
const route = useRoute()
const requestUrl = useRequestURL()
const authStore = useAuthStore()
const cartStore = useCartStore()
const kioskStore = useKioskStore()
const orderStore = useOrderStore()
const userStore = useUserStore()
const { t } = useI18n()

const countdown = ref(45)
let countdownTimer: ReturnType<typeof setInterval> | null = null
const receiptUser = ref<User | null>(null)
const showSurvey = ref(true)
const rating = ref(0)

const activeOrder = computed(() => orderStore.currentOrder)
const activeUser = computed(() => {
  const order = activeOrder.value
  if (!order) return null
  if (userStore.profile?.id === order.userId) return userStore.profile
  if (authStore.currentUser?.id === order.userId) return authStore.currentUser
  return receiptUser.value
})

const orderNumber = computed(() => {
  return activeOrder.value?.orderNumber || 'N/A'
})

const queuePosition = computed(() => {
  // Mock queue position - in real app would come from backend
  if (!activeOrder.value) return null
  const pos = Math.floor(Math.random() * 5) + 1
  return t('queue.position', { position: pos })
})

const pickupLocation = computed(() => {
  // Mock pickup location - in real app would come from backend
  return t('pickup.counter', { number: Math.floor(Math.random() * 5) + 1 })
})

const estimatedTime = computed(() => {
  return t('pickup.estimatedTime', { minutes: '4-6' })
})

const remainingBalance = computed(() => {
  const order = activeOrder.value
  if (!order) return 0
  if (userStore.profile?.id === order.userId) return userStore.balance
  return activeUser.value?.balance ?? 0
})

const paymentDetail = computed(() => {
  if (activeOrder.value?.paymentMethod === 'card') {
    return t('payment.cardApproved')
  }
  return t('success.remainingBalance', { balance: formatCurrency(remainingBalance.value) })
})

const receiptUrl = computed(() => {
  const id = activeOrder.value?.id || orderNumber.value
  return `${requestUrl.origin}/confirmation?orderId=${encodeURIComponent(id)}`
})

function startCountdown() {
  stopCountdown()
  countdown.value = 45
  countdownTimer = setInterval(() => {
    countdown.value--
    if (countdown.value <= 0) {
      stopCountdown()
      returnHome()
    }
  }, 1000)
}

function stopCountdown() {
  if (countdownTimer) {
    clearInterval(countdownTimer)
    countdownTimer = null
  }
}

function returnHome() {
  stopCountdown()
  cartStore.clearCart()
  orderStore.clearCurrentOrder()
  kioskStore.resetIdleTimer()
  kioskStore.navigateTo('attractor')
  router.push('/')
}

function setRating(value: number) {
  rating.value = value
  showSurvey.value = false
  // In real app, would send rating to backend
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
  if (activeOrder.value && activeOrder.value.paymentMethod !== 'card') {
    await ensureReceiptUser(activeOrder.value.userId)
  }
}

onMounted(() => {
  startCountdown()
})

onBeforeUnmount(() => {
  stopCountdown()
})

await hydrateConfirmation()
</script>

<style scoped>
.confirmation-screen {
  min-height: 100dvh;
  overflow-y: auto;
  background:
    linear-gradient(135deg, rgba(86, 163, 166, 0.18), rgba(255, 242, 117, 0.28)),
    #f7f1e7;
}

.confirmation-screen__content {
  display: grid;
  grid-template-columns: minmax(0, 1.18fr) minmax(360px, 0.82fr);
  gap: 22px;
  min-height: 100dvh;
  padding:
    calc(var(--kiosk-safe-top) + 34px)
    calc(var(--kiosk-safe-right) + 34px)
    calc(var(--kiosk-safe-bottom) + 34px)
    calc(var(--kiosk-safe-left) + 34px);
}

.confirmation-screen__number-panel,
.confirmation-screen__details,
.confirmation-screen__empty {
  display: flex;
  flex-direction: column;
}

.confirmation-screen__number-panel {
  align-items: center;
  justify-content: center;
  gap: 18px;
  padding: clamp(28px, 5vw, 64px);
  border: 1px solid rgba(86, 163, 166, 0.18);
  border-radius: 16px;
  background: rgba(255, 253, 248, 0.92);
  box-shadow: 0 18px 42px rgba(72, 74, 71, 0.1);
  text-align: center;
}

.confirmation-screen__success-container {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.confirmation-screen__success-mark,
.confirmation-screen__empty-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 132px;
  height: 132px;
  border-radius: 999px;
  background: rgba(45, 159, 99, 0.13);
}

.confirmation-screen__confetti {
  position: absolute;
  inset: -40px;
  pointer-events: none;
}

.confetti-piece {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 8px;
  height: 8px;
  border-radius: 2px;
  background: hsl(var(--hue, 140), 70%, 55%);
  opacity: 0;
  animation: confetti-piece 1s var(--ease-out-expo) var(--delay, 0s) both;
}

.confirmation-screen__eyebrow {
  color: var(--kiosk-success);
  font-size: 1rem;
  font-weight: 1000;
  text-transform: uppercase;
}

.confirmation-screen h1 {
  margin: 0;
  color: var(--kiosk-text);
  font-family: var(--kiosk-display-font);
  font-size: clamp(8rem, 20vw, 18rem);
  font-weight: 900;
  line-height: 0.76;
  text-transform: uppercase;
}

.confirmation-screen__number-panel p {
  max-width: 620px;
  margin: 0;
  color: var(--kiosk-text-muted);
  font-size: 1.2rem;
  font-weight: 900;
  line-height: 1.35;
}

/* Order Status */
.confirmation-screen__status {
  width: min(620px, 100%);
  margin-top: 16px;
}

.confirmation-screen__queue {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  border-radius: 999px;
  background: rgba(255, 140, 66, 0.1);
  color: var(--kiosk-ember-strong);
  font-weight: 800;
  font-size: 0.92rem;
}

/* Details Panel */
.confirmation-screen__details {
  gap: 16px;
  min-height: 0;
}

.confirmation-card,
.confirmation-screen__receipt-actions,
.confirmation-screen__footer {
  border: 1px solid rgba(92, 109, 112, 0.16);
  border-radius: 16px;
  background: rgba(255, 253, 248, 0.94);
  box-shadow: 0 10px 26px rgba(72, 74, 71, 0.08);
}

.confirmation-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
}

.confirmation-card--pickup {
  background:
    linear-gradient(135deg, rgba(255, 242, 117, 0.4), rgba(255, 253, 248, 0.94)),
    #fffdf8;
}

.confirmation-card--survey {
  background:
    linear-gradient(135deg, rgba(255, 140, 66, 0.08), rgba(255, 253, 248, 0.94)),
    #fffdf8;
}

.confirmation-card span {
  color: var(--kiosk-text-muted);
  font-size: 0.78rem;
  font-weight: 1000;
  text-transform: uppercase;
}

.confirmation-card strong {
  display: block;
  margin-top: 6px;
  color: var(--kiosk-text);
  font-size: 1.8rem;
  font-weight: 1000;
  line-height: 1;
}

.confirmation-card p,
.confirmation-screen__footer p {
  margin: 6px 0 0;
  color: var(--kiosk-text-muted);
  font-weight: 900;
  line-height: 1.35;
}

.confirmation-card__qr {
  display: grid;
  flex-shrink: 0;
  width: 154px;
  height: 154px;
  place-items: center;
  border-radius: 12px;
  background: #ffffff;
}

/* Receipt Actions */
.confirmation-screen__receipt-actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  padding: 12px;
}

.confirmation-screen__receipt-button {
  display: flex;
  min-height: 96px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1px solid rgba(92, 109, 112, 0.14);
  border-radius: 12px;
  background: #ffffff;
  color: var(--kiosk-text);
  font-weight: 1000;
  cursor: pointer;
  transition: all 0.2s var(--ease-spring);
}

.confirmation-screen__receipt-button:hover {
  border-color: var(--kiosk-ember);
  background: rgba(255, 140, 66, 0.04);
}

/* Rating Stars */
.confirmation-screen__rating {
  display: flex;
  gap: 8px;
  margin-top: 10px;
}

.confirmation-screen__star {
  display: inline-flex;
  padding: 4px;
  border: none;
  background: none;
  color: rgba(92, 109, 112, 0.3);
  cursor: pointer;
  transition: all 0.15s var(--ease-spring);
}

.confirmation-screen__star.is-filled {
  color: var(--kiosk-gold);
}

.confirmation-screen__star:hover {
  transform: scale(1.2);
}

/* Footer */
.confirmation-screen__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin-top: auto;
  padding: 18px;
}

/* Empty State */
.confirmation-screen__empty {
  min-height: 100dvh;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 32px;
  text-align: center;
}

.confirmation-screen__empty h2,
.confirmation-screen__empty p {
  margin: 0;
}

.confirmation-screen__empty h2 {
  color: var(--kiosk-text);
  font-size: 2rem;
  font-weight: 1000;
}

.confirmation-screen__empty p {
  max-width: 460px;
  color: var(--kiosk-text-muted);
  font-weight: 900;
}

/* Responsive */
@media (orientation: portrait) {
  .confirmation-screen__content {
    grid-template-columns: 1fr;
  }
}

</style>

<style>
html.layout-stack .confirmation-screen__content,
html.viewport-phone .confirmation-screen__content,
html.viewport-compact .confirmation-screen__content {
  grid-template-columns: 1fr;
  padding:
    calc(var(--kiosk-safe-top) + 18px)
    calc(var(--kiosk-safe-right) + 14px)
    calc(var(--kiosk-safe-bottom) + 18px)
    calc(var(--kiosk-safe-left) + 14px);
}

html.layout-stack .confirmation-screen h1 {
  font-size: clamp(5rem, 30vw, 10rem);
}

html.layout-stack .confirmation-card,
html.viewport-phone .confirmation-card,
html.viewport-compact .confirmation-card {
  align-items: flex-start;
  flex-direction: column;
}

html.layout-stack .confirmation-screen__receipt-actions,
html.viewport-phone .confirmation-screen__receipt-actions,
html.viewport-compact .confirmation-screen__receipt-actions {
  grid-template-columns: 1fr;
}

html.layout-stack .confirmation-screen__footer,
html.viewport-phone .confirmation-screen__footer,
html.viewport-compact .confirmation-screen__footer {
  align-items: stretch;
  flex-direction: column;
}
</style>
