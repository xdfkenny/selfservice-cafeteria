<template>
  <div class="checkout-page" @click="kioskStore.heartbeat()">

    <section class="checkout-progress checkout-surface no-print">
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

    <div v-if="loading" class="checkout-loading checkout-surface kiosk-surface">
      <el-skeleton :rows="6" animated />
    </div>

    <div v-else-if="currentOrder" class="checkout-layout kiosk-split-layout kiosk-split-layout--side-first">
      <aside class="checkout-summary kiosk-split-side kiosk-scroll-panel">
        <section class="checkout-summary__amount checkout-surface">
          <span class="checkout-summary__label">{{ t('checkout.amountDue') }}</span>
          <strong class="checkout-summary__value">{{ formatCurrency(currentOrder.total) }}</strong>
          <div class="checkout-summary__meta">
            <span>{{ t('cart.itemCount', { count: currentOrderItemCount }) }}</span>
            <span>{{ formatCurrency(currentOrder.subtotal) }} + {{ formatCurrency(currentOrder.tax) }}</span>
          </div>
        </section>

        <section class="checkout-summary__balance checkout-surface">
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
        <div v-if="orderStep === 'choose'" class="checkout-panel checkout-surface animate-fade-in">
          <div class="checkout-panel__header">
            <span class="kiosk-chip kiosk-chip--primary">{{ t('auth.choose.title') }}</span>
            <h2>{{ t('auth.choose.heading') }}</h2>
            <p>{{ t('auth.choose.subtitle') }}</p>
          </div>

          <div class="checkout-choose-options">
            <button class="checkout-choose-card checkout-choose-card--face" @click="goToFace">
              <KioskIcon name="face" size="lg" tone="accent" :filled="true" />
              <strong class="checkout-choose-card__label">{{ t('auth.choose.faceLabel') }}</strong>
              <span class="checkout-choose-card__desc">{{ t('auth.choose.faceDesc') }}</span>
            </button>

            <button class="checkout-choose-card checkout-choose-card--manual" @click="goToManual">
              <KioskIcon name="badge" size="lg" tone="steel" :filled="true" />
              <strong class="checkout-choose-card__label">{{ t('auth.choose.manualLabel') }}</strong>
              <span class="checkout-choose-card__desc">{{ t('auth.choose.manualDesc') }}</span>
            </button>
          </div>

          <div class="checkout-panel__actions">
            <KioskButton variant="secondary" size="large" icon="arrow_back" @click="router.push('/menu')">
              {{ t('common.back') }}
            </KioskButton>
          </div>
        </div>

        <div v-else-if="orderStep === 'face'" class="checkout-stage--scene">
          <FaceScanInterface
            :state="faceState"
            @scanned="onCheckoutFaceScanned"
            @cancel="orderStep = 'choose'"
            @staff-help="helpVisible = true"
          />
        </div>

        <div v-else-if="orderStep === 'manual'" class="checkout-panel checkout-surface animate-slide-in-up">
          <div class="checkout-panel__header">
            <span class="kiosk-chip kiosk-chip--primary">{{ t('auth.choose.manualLabel') }}</span>
            <h2>{{ t('auth.manual.title') }}</h2>
            <p>{{ t('auth.manual.subtitle') }}</p>
          </div>

          <div class="checkout-panel__field">
            <label class="checkout-panel__label">{{ t('auth.faceScan.enterId') }}</label>
            <KioskInput
              v-model="manualUserId"
              prefix-icon="badge"
              :placeholder="t('auth.manual.studentIdPlaceholder')"
              :maxlength="24"
              @keyup.enter="lookupCheckoutManualUser"
            />
          </div>

          <p v-if="manualLookupError" class="checkout-panel__error">{{ manualLookupError }}</p>

          <div class="checkout-panel__actions">
            <KioskButton variant="secondary" size="large" icon="arrow_back" @click="orderStep = 'choose'">
              {{ t('common.back') }}
            </KioskButton>
            <KioskButton variant="primary" size="large" icon="arrow_forward" :disabled="!manualUserId.trim()" @click="lookupCheckoutManualUser">
              {{ t('auth.manual.continue') }}
            </KioskButton>
          </div>
        </div>

        <div v-else-if="orderStep === 'review'" class="checkout-panel checkout-surface animate-slide-in-up">
          <div class="checkout-panel__header">
            <span class="kiosk-chip kiosk-chip--success">{{ t('auth.manual.stageConfirm') }}</span>
            <h2>{{ t('auth.faceScan.matchFound') }}</h2>
            <p>{{ t('auth.faceScan.successHint') }}</p>
          </div>

          <div class="checkout-review-profile">
            <el-avatar :size="108" :src="userPhoto" class="checkout-review-profile__avatar" />
            <div class="checkout-review-profile__identity">
              <h3>{{ userName }}</h3>
              <p>{{ userGrade }}</p>
            </div>
          </div>

          <div class="checkout-panel__band">
            <span>{{ t('checkout.amountDue') }}</span>
            <strong>{{ formatCurrency(currentOrder.total) }}</strong>
          </div>

          <div class="checkout-panel__actions">
            <KioskButton variant="secondary" size="large" icon="arrow_back" @click="orderStep = 'choose'">
              {{ t('common.back') }}
            </KioskButton>
            <KioskButton variant="primary" size="large" icon="pin" @click="orderStep = 'pin'">
              {{ t('auth.manual.continue') }}
            </KioskButton>
          </div>
        </div>

        <div v-else-if="orderStep === 'pin'" class="checkout-panel checkout-surface animate-slide-in-up">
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
            @back="orderStep = 'review'"
            @lockout="orderStep = 'error'"
          />
        </div>

        <div v-else-if="orderStep === 'processing'" class="checkout-panel checkout-surface checkout-panel--status animate-fade-in">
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

        <div v-else-if="orderStep === 'success'" class="checkout-panel checkout-surface checkout-panel--status animate-fade-in">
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

        <div v-else-if="orderStep === 'error'" class="checkout-panel checkout-surface checkout-panel--status animate-fade-in">
          <div class="checkout-panel__status-icon checkout-panel__status-icon--error">
            <KioskIcon name="warning" size="xl" tone="danger" :filled="true" />
          </div>
          <h2 class="checkout-panel__title--danger">{{ t('common.error') }}</h2>
          <p>{{ checkoutError || t('checkout.retryHint') }}</p>
          <div class="checkout-panel__actions">
            <KioskButton variant="secondary" size="large" icon="restaurant_menu" @click="router.push('/menu')">
              {{ t('cart.addMore') }}
            </KioskButton>
            <KioskButton variant="primary" size="large" icon="replay" @click="orderStep = 'choose'">
              {{ t('common.retry') }}
            </KioskButton>
          </div>
        </div>
      </section>
    </div>

    <ClientOnly>
      <HelpModal
        :visible="helpVisible"
        @close="helpVisible = false"
        @return-home="helpVisible = false"
      />
    </ClientOnly>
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
const orderStep = ref<'choose' | 'face' | 'manual' | 'review' | 'pin' | 'processing' | 'success' | 'error'>('choose')
const pinKeypadRef = ref<any>(null)
const currentOrder = ref<Order | null>(null)
const checkoutError = ref('')
const faceState = ref<'scanning' | 'processing' | 'success' | 'no-match' | 'error'>('scanning')
const manualUserId = ref('')
const manualLookupError = ref('')
const scannedUserId = ref('')
const userName = ref('')
const userGrade = ref('')
const userPhoto = ref('')
const helpVisible = ref(false)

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
  if (key === 'verify') {
    if (orderStep.value === 'success' || orderStep.value === 'processing') return 'done'
    return 'active'
  }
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

async function populateCheckoutUser(userId: string) {
  scannedUserId.value = userId
  await userStore.fetchProfile(userId)
  await userStore.fetchBalance(userId)

  if (!userStore.profile) {
    throw new Error('User not found')
  }

  userName.value = userStore.profile.name
  userGrade.value = userStore.profile.grade
  userPhoto.value = userStore.profile.photo
}

function goToFace() {
  orderStep.value = 'face'
  faceState.value = 'scanning'
}

function goToManual() {
  orderStep.value = 'manual'
  manualUserId.value = ''
  manualLookupError.value = ''
}

async function onCheckoutFaceScanned(userId: string) {
  if (!userId) return

  try {
    faceState.value = 'success'
    await populateCheckoutUser(userId)
    orderStep.value = 'review'
  } catch {
    faceState.value = 'error'
  }
}

async function lookupCheckoutManualUser() {
  manualLookupError.value = ''

  if (!manualUserId.value.trim()) return

  try {
    await populateCheckoutUser(manualUserId.value.trim())
    orderStep.value = 'review'
  } catch {
    manualLookupError.value = t('auth.manual.userNotFound')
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

.checkout-surface {
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 28px;
  background: rgba(255, 251, 244, 0.95);
  box-shadow: var(--kiosk-shadow-soft);
  padding: 20px;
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

.checkout-choose-options {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  width: 100%;
  max-width: 500px;
}

.checkout-choose-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 28px 18px;
  border: 2px solid rgba(209, 197, 180, 0.92);
  border-radius: 28px;
  background: rgba(255, 251, 244, 0.96);
  color: var(--kiosk-text);
  cursor: pointer;
  transition: transform 0.16s ease, border-color 0.2s ease, box-shadow 0.2s ease;
  text-align: center;
}

.checkout-choose-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 16px 32px rgba(24, 23, 19, 0.1);
}

.checkout-choose-card--face:hover,
.checkout-choose-card--manual:hover {
  border-color: rgba(20, 110, 104, 0.38);
}

.checkout-choose-card__label {
  font-size: 1.2rem;
  font-weight: 900;
}

.checkout-choose-card__desc {
  font-size: 0.84rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
  line-height: 1.4;
}

.checkout-stage--scene {
  position: fixed;
  inset: 0;
  z-index: 800;
}

.checkout-review-profile {
  display: flex;
  align-items: center;
  gap: 16px;
  width: 100%;
  max-width: 400px;
}

.checkout-review-profile__avatar {
  border: 4px solid rgba(20, 110, 104, 0.12);
  flex-shrink: 0;
}

.checkout-review-profile__identity h3,
.checkout-review-profile__identity p {
  margin: 0;
}

.checkout-review-profile__identity h3 {
  font-size: 1.5rem;
  font-weight: 900;
  color: var(--kiosk-text);
}

.checkout-review-profile__identity p {
  margin-top: 6px;
  color: var(--kiosk-text-muted);
  font-size: 0.92rem;
  font-weight: 700;
}

.checkout-panel__field {
  width: 100%;
  max-width: 420px;
}

.checkout-panel__label {
  display: block;
  margin-bottom: 10px;
  color: var(--kiosk-text-muted);
  font-size: 0.82rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.checkout-panel__error {
  margin: 12px 0 0;
  color: var(--kiosk-danger);
  font-size: 0.9rem;
  font-weight: 800;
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

:global(html.layout-stack) .checkout-summary__meta,
:global(html.layout-stack) .checkout-panel__band,
:global(html.layout-stack) .checkout-panel__actions,
:global(html.viewport-phone) .checkout-summary__meta,
:global(html.viewport-phone) .checkout-panel__band,
:global(html.viewport-phone) .checkout-panel__actions,
:global(html.viewport-compact) .checkout-summary__meta,
:global(html.viewport-compact) .checkout-panel__band,
:global(html.viewport-compact) .checkout-panel__actions {
  align-items: flex-start;
  flex-direction: column;
}
</style>
