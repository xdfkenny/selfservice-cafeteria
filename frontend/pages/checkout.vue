<template>
  <div class="checkout-screen kiosk-hardware-shell" @click="kioskStore.heartbeat()">
    <div v-if="orderStep !== 'face'" class="checkout-screen__header-wrapper">
      <KioskHeader
        :subtitle="t('checkout.title')"
        :title="t('payment.title')"
        :show-cart="false"
      />
    </div>

    <CheckoutProgressRail
      v-if="showStepper"
      :stages="checkoutStages"
      :active-step="checkoutActiveStep"
      :aria-label="t('checkout.title')"
    />

    <KioskErrorBoundary
      v-if="orderStep === 'face'"
      :reset-key="checkoutFaceBoundaryKey"
      :eyebrow="t('auth.faceScan.title')"
      :title="t('recovery.face.title')"
      :description="t('recovery.face.description')"
      :retry-label="t('recovery.actions.retryScan')"
      :secondary-label="t('recovery.actions.useStudentId')"
      secondary-icon="badge"
      :staff-label="t('help.callStaff')"
      @reset="resetCheckoutFaceScan"
      @secondary="goToManual"
      @staff-help="helpVisible = true"
      @captured="handleBoundaryCaptured('checkout-face', $event)"
    >
      <FaceScanInterface
        :key="checkoutFaceBoundaryKey"
        :state="faceState"
        @scanned="onCheckoutFaceScanned"
        @cancel="orderStep = 'choose'"
        @manual="goToManual"
        @staff-help="helpVisible = true"
      />
    </KioskErrorBoundary>

    <template v-else>
      <main class="checkout-screen__main">
        <div v-if="loading" class="checkout-screen__loading">
          <div class="checkout-screen__loading-card kiosk-card">
            <div class="checkout-screen__loading-line kiosk-shimmer" />
            <div class="checkout-screen__loading-line checkout-screen__loading-line--short kiosk-shimmer" />
            <div class="checkout-screen__loading-button kiosk-shimmer" />
          </div>
        </div>

        <KioskErrorBoundary
          v-else-if="currentOrder"
          :reset-key="checkoutFlowBoundaryKey"
          :eyebrow="t('checkout.title')"
          :title="t('recovery.checkout.title')"
          :description="t('recovery.checkout.description')"
          :retry-label="t('recovery.actions.retryPayment')"
          :secondary-label="t('cart.addMore')"
          secondary-icon="restaurant_menu"
          :staff-label="t('help.callStaff')"
          @reset="resetCheckoutFlow"
          @secondary="router.push('/menu')"
          @staff-help="helpVisible = true"
          @captured="handleBoundaryCaptured('checkout-flow', $event)"
        >
          <CheckoutMethodChooser
            v-if="orderStep === 'choose'"
            @face="goToFace"
            @manual="goToManual"
            @card="goToCard"
            @back="router.push('/menu')"
          />

          <CheckoutManualLookup
            v-else-if="orderStep === 'manual'"
            v-model="manualUserId"
            :error="manualLookupError"
            :loading="manualLookupPending"
            @submit="lookupCheckoutManualUser"
            @back="orderStep = 'choose'"
          />

          <CheckoutReviewPanel
            v-else-if="orderStep === 'review'"
            :order="currentOrder"
            :selected-payment-method="selectedPaymentMethod"
            :selected-payment-label="selectedPaymentLabel"
            :selected-payment-icon="selectedPaymentIcon"
            :item-count="currentOrderItemCount"
            :current-balance="userStore.balance"
            :projected-remaining-balance="projectedRemainingBalance"
            :can-cover-payment="canCoverPayment"
          />

          <CheckoutPinStep
            v-else-if="orderStep === 'pin'"
            ref="pinKeypadRef"
            :amount-label="formatCurrency(currentOrder.total)"
            :reset-key="checkoutPinBoundaryKey"
            :current-attempts="authStore.pinAttempts"
            :max-attempts="3"
            @complete="onPaymentPinComplete"
            @back="orderStep = 'review'"
            @lockout="orderStep = 'error'"
            @reset="resetCheckoutPin"
            @staff-help="helpVisible = true"
            @captured="handleBoundaryCaptured('checkout-pin', $event)"
          />

          <CheckoutProcessingStep
            v-else-if="orderStep === 'processing'"
            :hint="processingHint"
          />

          <CheckoutSuccessStep
            v-else-if="orderStep === 'success'"
            :order-number="orderStore.orderNumber || 'N/A'"
            :detail="successDetail"
            @done="router.push('/confirmation')"
          />

          <CheckoutErrorStep
            v-else-if="orderStep === 'error'"
            :message="checkoutError || t('checkout.retryHint')"
            @add-more="router.push('/menu')"
            @retry="returnToPaymentChoice"
          />
        </KioskErrorBoundary>
      </main>
    </template>

    <footer v-if="orderStep === 'review' && !checkoutFlowPaused" class="checkout-screen__footer kiosk-lower-action-zone">
      <KioskButton variant="secondary" size="large" icon="arrow_back" @click="returnToPaymentChoice">
        {{ t('common.back') }}
      </KioskButton>

      <div class="checkout-screen__footer-total">
        <span>{{ t('cart.total') }}</span>
        <strong>{{ formatCurrency(currentOrder?.total ?? 0) }}</strong>
      </div>

      <KioskButton
        variant="primary"
        size="xlarge"
        :icon="selectedPaymentMethod === 'card' ? 'credit_card' : 'lock'"
        :disabled="selectedPaymentMethod === 'balance' && !canCoverPayment"
        @click="continueFromReview"
      >
        {{ selectedPaymentMethod === 'card' ? t('payment.payWithCard') : t('checkout.confirmAndPay') }}
      </KioskButton>
    </footer>

    <ClientOnly>
      <HelpModal
        :visible="helpVisible"
        @close="helpVisible = false"
        @call-staff="handleHelpCall"
        @return-home="returnHomeFromHelp"
      />
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { CHECKOUT_STAGE_PRESENTATION } from '~/constants/kioskPresentation'
import { useHelpActions } from '~/composables/useHelpActions'
import { useAuthStore } from '~/stores/auth.store'
import { useCartStore } from '~/stores/cart.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useOrderStore } from '~/stores/order.store'
import { useUserStore } from '~/stores/user.store'
import type { Order } from 'shared/types/index'
import { formatCurrency } from '~/utils/formatCurrency'
import { useI18n, useRouter } from '#imports'

const router = useRouter()
const authStore = useAuthStore()
const cartStore = useCartStore()
const kioskStore = useKioskStore()
const orderStore = useOrderStore()
const userStore = useUserStore()
const { notifyStaff } = useHelpActions()
const { t } = useI18n()

const loading = ref(false)
const orderStep = ref<'choose' | 'face' | 'manual' | 'review' | 'pin' | 'processing' | 'success' | 'error'>('choose')
const pinKeypadRef = ref<any>(null)
const currentOrder = ref<Order | null>(null)
const checkoutError = ref('')
const faceState = ref<'scanning' | 'processing' | 'success' | 'no-match' | 'error'>('scanning')
const manualUserId = ref('')
const manualLookupError = ref('')
const manualLookupPending = ref(false)
const scannedUserId = ref('')
const userName = ref('')
const userGrade = ref('')
const userPhoto = ref('')
const helpVisible = ref(false)
const selectedPaymentMethod = ref<'balance' | 'card'>('balance')
const checkoutFaceBoundaryKey = ref(0)
const checkoutPinBoundaryKey = ref(0)
const checkoutFlowBoundaryKey = ref(0)
const checkoutFlowPaused = ref(false)

const CARD_TERMINAL_USER_ID = 'card-terminal'

const showStepper = computed(() => {
  return orderStep.value !== 'choose' && orderStep.value !== 'manual' && orderStep.value !== 'face'
})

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

const selectedPaymentLabel = computed(() => {
  return selectedPaymentMethod.value === 'card' ? t('payment.card') : t('payment.balance')
})

const selectedPaymentIcon = computed(() => {
  return selectedPaymentMethod.value === 'card' ? 'credit_card' : 'account_balance_wallet'
})

const processingHint = computed(() => {
  const amount = formatCurrency(currentOrder.value?.total ?? 0)
  return selectedPaymentMethod.value === 'card'
    ? t('payment.cardProcessingHint', { amount })
    : t('checkout.processingHint', { amount })
})

const successDetail = computed(() => {
  return selectedPaymentMethod.value === 'card'
    ? t('payment.cardApproved')
    : t('checkout.remainingBalance', { balance: formatCurrency(userStore.balance) })
})

const checkoutActiveStep = computed(() => {
  switch (orderStep.value) {
    case 'pin':
      return 1
    case 'processing':
      return 2
    case 'success':
      return 3
    default:
      return 0
  }
})

onMounted(() => {
  buildOrderFromCart()
})

function buildOrderFromCart() {
  if (cartStore.isCartEmpty) {
    router.push('/menu')
    return
  }

  const checkoutCart = cartStore.toCheckoutCart()

  currentOrder.value = {
    id: '',
    userId: scannedUserId.value,
    items: checkoutCart.items,
    subtotal: checkoutCart.subtotal,
    discounts: checkoutCart.discounts,
    tax: checkoutCart.tax,
    total: checkoutCart.total,
    paymentMethod: selectedPaymentMethod.value,
    status: 'pending',
    orderNumber: '',
    createdAt: new Date().toISOString(),
  }
}

async function populateCheckoutUser(userId: string) {
  scannedUserId.value = userId
  setDraftPaymentMethod('balance')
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
  setDraftPaymentMethod('balance')
  orderStep.value = 'face'
  faceState.value = 'scanning'
}

function goToManual() {
  setDraftPaymentMethod('balance')
  orderStep.value = 'manual'
  manualUserId.value = ''
  manualLookupError.value = ''
  manualLookupPending.value = false
}

function goToCard() {
  scannedUserId.value = CARD_TERMINAL_USER_ID
  userName.value = ''
  userGrade.value = ''
  userPhoto.value = ''
  setDraftPaymentMethod('card')
  orderStep.value = 'review'
}

function setDraftPaymentMethod(method: 'balance' | 'card') {
  selectedPaymentMethod.value = method
  if (currentOrder.value) {
    currentOrder.value = {
      ...currentOrder.value,
      userId: method === 'card' ? CARD_TERMINAL_USER_ID : scannedUserId.value,
      paymentMethod: method,
    }
  }
}

function returnToPaymentChoice() {
  checkoutError.value = ''
  checkoutFlowPaused.value = false
  scannedUserId.value = ''
  setDraftPaymentMethod('balance')
  orderStep.value = 'choose'
}

function resetCheckoutFaceScan() {
  faceState.value = 'scanning'
  checkoutFaceBoundaryKey.value++
}

function resetCheckoutPin() {
  checkoutError.value = ''
  orderStep.value = 'pin'
  checkoutPinBoundaryKey.value++
}

function resetCheckoutFlow() {
  checkoutError.value = ''
  checkoutFlowPaused.value = false
  checkoutFlowBoundaryKey.value++
  returnToPaymentChoice()
}

function handleBoundaryCaptured(surface: string, payload: { error: unknown; info: string }) {
  if (surface === 'checkout-flow') {
    checkoutFlowPaused.value = true
  }

  if (import.meta.dev) {
    console.error(`[CheckoutBoundary:${surface}]`, payload.info, payload.error)
  }
}

function handleHelpCall() {
  helpVisible.value = false
  notifyStaff()
}

function returnHomeFromHelp() {
  helpVisible.value = false
  router.push('/')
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

  if (!manualUserId.value.trim() || manualLookupPending.value) return

  manualLookupPending.value = true

  try {
    await populateCheckoutUser(manualUserId.value.trim())
    orderStep.value = 'review'
  } catch {
    manualLookupError.value = t('auth.manual.userNotFound')
  } finally {
    manualLookupPending.value = false
  }
}

function buildCheckoutCart(): import('shared/types/index').Cart {
  return cartStore.toCheckoutCart()
}

function continueFromReview() {
  if (selectedPaymentMethod.value === 'card') {
    void submitCardPayment()
    return
  }

  orderStep.value = 'pin'
}

async function submitCardPayment() {
  if (!currentOrder.value) return

  checkoutError.value = ''
  orderStep.value = 'processing'

  try {
    const order = await orderStore.createCardOrder(buildCheckoutCart(), CARD_TERMINAL_USER_ID)
    currentOrder.value = order
    cartStore.clearCart()
    kioskStore.heartbeat()
    orderStep.value = 'success'
  } catch (error: any) {
    const statusCode = Number(error?.statusCode ?? error?.data?.statusCode ?? error?.response?.status)
    const statusMessage = String(error?.statusMessage ?? error?.data?.statusMessage ?? '')
    checkoutError.value = statusCode === 402 || statusMessage.includes('Card')
      ? t('payment.cardDeclined')
      : t('payment.cardUnavailable')
    orderStep.value = 'error'
  }
}

async function onPaymentPinComplete(pin: string) {
  if (!currentOrder.value || !scannedUserId.value) return

  checkoutError.value = ''

  try {
    await authStore.login(scannedUserId.value, pin)
  } catch {
    if (authStore.isLocked) {
      checkoutError.value = t('auth.pin.locked')
      orderStep.value = 'error'
      return
    }

    orderStep.value = 'pin'
    await nextTick()
    pinKeypadRef.value?.triggerError()
    return
  }

  if (userStore.balance < currentOrder.value.total) {
    checkoutError.value = t('payment.insufficientFunds')
    orderStep.value = 'error'
    return
  }

  orderStep.value = 'processing'

  try {
    const order = await orderStore.createOrder(scannedUserId.value, buildCheckoutCart())
    currentOrder.value = order
    userStore.debitBalance(order.total)
    cartStore.clearCart()
    authStore.resetPinAttempts()
    kioskStore.heartbeat()
    orderStep.value = 'success'
  } catch (error: any) {
    const statusCode = Number(error?.statusCode ?? error?.data?.statusCode ?? error?.response?.status)
    const statusMessage = String(error?.statusMessage ?? error?.data?.statusMessage ?? '')
    checkoutError.value = statusCode === 409 || statusMessage.includes('Insufficient balance')
      ? t('payment.insufficientFunds')
      : t('common.error')
    orderStep.value = 'error'
  }
}
</script>

<style scoped>
.checkout-screen {
  height: 100dvh;
  overflow: hidden;
}

.checkout-screen__header-wrapper {
  flex-shrink: 0;
}

.checkout-screen__footer-total span {
  display: block;
  color: var(--kiosk-ember-strong);
  font-size: 0.78rem;
  font-weight: 1000;
  line-height: 1.1;
  text-transform: uppercase;
}

.checkout-screen__main {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding:
    24px
    calc(var(--kiosk-safe-right) + 28px)
    160px
    calc(var(--kiosk-safe-left) + 28px);
}

.checkout-screen__loading {
  display: grid;
  min-height: 100%;
  place-items: center;
}

.checkout-screen__loading-card {
  display: grid;
  gap: 18px;
  width: min(520px, 100%);
  padding: 24px;
}

.checkout-screen__loading-line {
  height: 28px;
  border-radius: 999px;
}

.checkout-screen__loading-line--short {
  width: 60%;
}

.checkout-screen__loading-button {
  height: 78px;
  border-radius: 999px;
}

.checkout-screen__footer {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding:
    18px
    calc(var(--kiosk-safe-right) + 32px)
    calc(var(--kiosk-safe-bottom) + 18px)
    calc(var(--kiosk-safe-left) + 32px);
  border-top: 1px solid rgba(92, 109, 112, 0.18);
  background: rgba(255, 253, 248, 0.98);
  box-shadow: 0 -18px 42px rgba(72, 74, 71, 0.12);
}

.checkout-screen__footer-total {
  margin-left: auto;
  text-align: right;
}

.checkout-screen__footer-total strong {
  display: block;
  margin-top: 4px;
  color: var(--kiosk-ember-strong);
  font-family: var(--kiosk-display-font);
  font-size: 3rem;
  font-weight: 900;
  line-height: 0.82;
}

</style>

<style>
html.layout-stack .checkout-screen__main {
  padding-inline: calc(var(--kiosk-safe-left) + 14px) calc(var(--kiosk-safe-right) + 14px);
}

html.layout-stack .checkout-screen__footer,
html.viewport-phone .checkout-screen__footer,
html.viewport-compact .checkout-screen__footer {
  align-items: stretch;
  flex-direction: column;
  padding-inline: calc(var(--kiosk-safe-left) + 14px) calc(var(--kiosk-safe-right) + 14px);
}

html.layout-stack .checkout-screen__footer-total {
  margin-left: 0;
  text-align: left;
}
</style>
