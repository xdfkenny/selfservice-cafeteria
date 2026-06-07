<template>
  <div class="checkout-screen kiosk-hardware-shell" @click="kioskStore.heartbeat()">
    <header v-if="orderStep !== 'face'" class="checkout-screen__header">
      <div class="checkout-screen__brand">
        <NuxtImg src="/LOGO.png" alt="Logo" class="checkout-screen__logo" />
        <div>
          <span>{{ t('checkout.title') }}</span>
          <h1>{{ t('payment.title') }}</h1>
        </div>
      </div>

      <ClientOnly>
        <el-dropdown trigger="click" @command="changeLanguage">
          <button type="button" class="checkout-screen__language kiosk-touch-target">
            <FlagIcon :country-code="activeLanguage.flag" :size="28" />
            <KioskIcon name="expand_more" size="sm" tone="steel" />
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item
                v-for="lang in SUPPORTED_LANGUAGES"
                :key="lang.code"
                :command="lang.code"
              >
                <span class="flex items-center gap-2">
                  <FlagIcon :country-code="lang.flag" :size="20" />
                  <span>{{ lang.nativeName }}</span>
                </span>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <template #fallback>
          <div class="w-14 h-14" />
        </template>
      </ClientOnly>
    </header>

    <nav v-if="showStepper" class="checkout-screen__progress" :aria-label="t('checkout.title')">
      <div
        v-for="(stage, index) in checkoutStages"
        :key="stage.key"
        class="checkout-screen__progress-step"
        :class="{
          'is-active': index === checkoutActiveStep,
          'is-done': index < checkoutActiveStep,
        }"
      >
        <span class="checkout-screen__progress-icon">
          <KioskIcon :name="stage.icon" size="sm" color="currentColor" :filled="index <= checkoutActiveStep" />
        </span>
        <span>{{ stage.label }}</span>
      </div>
    </nav>

    <FaceScanInterface
      v-if="orderStep === 'face'"
      :state="faceState"
      @scanned="onCheckoutFaceScanned"
      @cancel="orderStep = 'choose'"
      @staff-help="helpVisible = true"
    />

    <template v-else>
      <main class="checkout-screen__main">
        <div v-if="loading" class="checkout-screen__loading">
          <div class="checkout-screen__loading-card kiosk-card">
            <div class="checkout-screen__loading-line kiosk-shimmer" />
            <div class="checkout-screen__loading-line checkout-screen__loading-line--short kiosk-shimmer" />
            <div class="checkout-screen__loading-button kiosk-shimmer" />
          </div>
        </div>

        <template v-else-if="currentOrder">
          <section v-if="orderStep === 'choose'" class="checkout-step checkout-step--center">
            <div class="checkout-step__heading">
              <span>{{ t('auth.choose.title') }}</span>
              <h2>{{ t('auth.choose.heading') }}</h2>
              <p>{{ t('auth.choose.subtitle') }}</p>
            </div>

            <div class="checkout-method-grid">
              <button type="button" class="checkout-method-card kiosk-payment-card" @click="goToFace">
                <span class="checkout-method-card__icon">
                  <KioskIcon name="face" size="xl" tone="primary" :filled="true" />
                </span>
                <strong>{{ t('auth.choose.faceLabel') }}</strong>
                <span>{{ t('auth.choose.faceDesc') }}</span>
              </button>
              <button type="button" class="checkout-method-card kiosk-payment-card" @click="goToManual">
                <span class="checkout-method-card__icon">
                  <KioskIcon name="badge" size="xl" tone="steel" :filled="true" />
                </span>
                <strong>{{ t('auth.choose.manualLabel') }}</strong>
                <span>{{ t('auth.choose.manualDesc') }}</span>
              </button>
              <button type="button" class="checkout-method-card kiosk-payment-card" @click="goToCard">
                <span class="checkout-method-card__icon">
                  <KioskIcon name="credit_card" size="xl" tone="primary" :filled="true" />
                </span>
                <strong>{{ t('payment.card') }}</strong>
                <span>{{ t('payment.cardTerminalDesc') }}</span>
              </button>
            </div>

            <KioskButton variant="secondary" size="large" icon="arrow_back" @click="router.push('/menu')">
              {{ t('common.back') }}
            </KioskButton>
          </section>

          <section v-else-if="orderStep === 'manual'" class="checkout-step checkout-step--center">
            <div class="checkout-step__heading">
              <span>{{ t('auth.manual.stageIdentify') }}</span>
              <h2>{{ t('auth.manual.title') }}</h2>
              <p>{{ t('auth.manual.subtitle') }}</p>
            </div>

            <div class="checkout-manual-card kiosk-card">
              <label for="checkout-manual-user">{{ t('auth.faceScan.enterId') }}</label>
              <KioskInput
                id="checkout-manual-user"
                v-model="manualUserId"
                prefix-icon="badge"
                :placeholder="t('auth.manual.studentIdPlaceholder')"
                :maxlength="24"
                @keyup.enter="lookupCheckoutManualUser"
              />
              <p v-if="manualLookupError" class="checkout-screen__error-text">{{ manualLookupError }}</p>
            </div>

            <div class="checkout-screen__button-row">
              <KioskButton variant="secondary" size="large" icon="arrow_back" @click="orderStep = 'choose'">
                {{ t('common.back') }}
              </KioskButton>
              <KioskButton variant="primary" size="xlarge" icon="arrow_forward" icon-position="trailing" :disabled="!manualUserId.trim()" @click="lookupCheckoutManualUser">
                {{ t('auth.manual.continue') }}
              </KioskButton>
            </div>
          </section>

          <section v-else-if="orderStep === 'review'" class="checkout-review">
            <div class="checkout-review__payment kiosk-payment-card">
              <div class="checkout-review__terminal">
                <span class="checkout-review__terminal-icon kiosk-nfc-rings">
                  <KioskIcon :name="selectedPaymentIcon" size="xl" tone="primary" :filled="true" />
                </span>
                <div>
                  <span>{{ t('payment.method') }}</span>
                  <strong>{{ selectedPaymentLabel }}</strong>
                </div>
              </div>

              <div class="checkout-review__amount">
                <span>{{ t('checkout.amountDue') }}</span>
                <strong>{{ formatCurrency(currentOrder.total) }}</strong>
              </div>

              <div v-if="selectedPaymentMethod === 'card'" class="checkout-review__payment-options">
                <span><KioskIcon name="contactless" size="sm" tone="primary" /> NFC</span>
                <span><KioskIcon name="credit_card" size="sm" tone="steel" /> EMV</span>
                <span><KioskIcon name="swap_horiz" size="sm" tone="accent" /> Swipe</span>
              </div>
              <div v-else class="checkout-review__payment-options">
                <span><KioskIcon name="lock" size="sm" tone="primary" /> PIN</span>
                <span><KioskIcon name="verified_user" size="sm" tone="steel" /> {{ t('checkout.steps.verify') }}</span>
                <span><KioskIcon name="account_balance_wallet" size="sm" tone="accent" /> {{ t('payment.balance') }}</span>
              </div>
            </div>

            <aside class="checkout-review__summary kiosk-card">
              <div class="checkout-review__summary-head">
                <span>{{ t('cart.title') }}</span>
                <strong>{{ t('cart.itemCount', { count: currentOrderItemCount }) }}</strong>
              </div>

              <div class="checkout-review__items">
                <div
                  v-for="(item, index) in currentOrder.items"
                  :key="`${item.productId}-${index}`"
                  class="checkout-review__item"
                >
                  <NuxtImg :src="item.image" :alt="item.name[locale] || item.name.en" width="72" height="72" fit="cover" />
                  <div>
                    <strong>{{ item.name[locale] || item.name.en }}</strong>
                    <span>{{ t(`product.portions.${item.portion}`) }} x{{ item.quantity }}</span>
                  </div>
                  <b>{{ formatCurrency(item.unitPrice * item.quantity) }}</b>
                </div>
              </div>

              <dl class="checkout-review__totals">
                <div>
                  <dt>{{ t('cart.subtotal') }}</dt>
                  <dd>{{ formatCurrency(currentOrder.subtotal) }}</dd>
                </div>
                <div v-for="discount in currentOrder.discounts" :key="discount.label" class="is-discount">
                  <dt>{{ discount.label }}</dt>
                  <dd>-{{ formatCurrency(discount.amount) }}</dd>
                </div>
                <div>
                  <dt>{{ t('cart.tax') }}</dt>
                  <dd>{{ formatCurrency(currentOrder.tax) }}</dd>
                </div>
                <div class="is-total">
                  <dt>{{ t('cart.total') }}</dt>
                  <dd>{{ formatCurrency(currentOrder.total) }}</dd>
                </div>
              </dl>

              <div v-if="selectedPaymentMethod === 'balance'" class="checkout-review__balance" :class="{ 'is-low': !canCoverPayment }">
                <div>
                  <span>{{ t('payment.balance') }}</span>
                  <strong>{{ formatCurrency(userStore.balance) }}</strong>
                </div>
                <div>
                  <span>{{ t('checkout.projectedBalance') }}</span>
                  <strong>{{ formatCurrency(projectedRemainingBalance) }}</strong>
                </div>
              </div>
              <div v-else class="checkout-review__terminal-note">
                <KioskIcon name="contactless" size="md" tone="primary" :filled="true" />
                <div>
                  <strong>{{ t('payment.cardTerminalReady') }}</strong>
                  <span>{{ t('payment.cardTerminalSecure') }}</span>
                </div>
              </div>
            </aside>
          </section>

          <section v-else-if="orderStep === 'pin'" class="checkout-step checkout-step--center checkout-step--pin">
            <div class="checkout-step__heading">
              <span>{{ t('checkout.steps.verify') }}</span>
              <h2>{{ t('checkout.verifyPin') }}</h2>
              <p>{{ t('checkout.verifyHint') }}</p>
            </div>

            <div class="checkout-pin-amount kiosk-card">
              <KioskIcon name="lock" size="md" tone="primary" :filled="true" />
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
          </section>

          <section v-else-if="orderStep === 'processing'" class="checkout-step checkout-step--center">
            <div class="checkout-processing">
              <div class="checkout-processing__mark">
                <KioskIcon name="autorenew" size="xl" tone="primary" :filled="true" class="animate-spin" />
              </div>
              <h2>{{ t('checkout.processing') }}</h2>
              <p>{{ processingHint }}</p>
              <div class="checkout-processing__bar"><span /></div>
            </div>
          </section>

          <section v-else-if="orderStep === 'success'" class="checkout-step checkout-step--center">
            <div class="checkout-success">
              <div class="checkout-success__icon">
                <KioskIcon name="check_circle" size="xl" tone="success" :filled="true" />
              </div>
              <h2>{{ t('checkout.success') }}</h2>
              <p>{{ t('checkout.orderNumber', { number: orderStore.orderNumber || 'N/A' }) }}</p>
              <span>{{ successDetail }}</span>
              <KioskButton variant="primary" size="xlarge" icon="check_circle" @click="router.push('/confirmation')">
                {{ t('checkout.done') }}
              </KioskButton>
            </div>
          </section>

          <section v-else-if="orderStep === 'error'" class="checkout-step checkout-step--center">
            <div class="checkout-error kiosk-card">
              <KioskIcon name="warning" size="xl" tone="danger" :filled="true" />
              <h2>{{ t('common.error') }}</h2>
              <p>{{ checkoutError || t('checkout.retryHint') }}</p>
              <div class="checkout-screen__button-row">
                <KioskButton variant="secondary" size="large" icon="restaurant_menu" @click="router.push('/menu')">
                  {{ t('cart.addMore') }}
                </KioskButton>
                <KioskButton variant="primary" size="large" icon="replay" @click="returnToPaymentChoice">
                  {{ t('common.retry') }}
                </KioskButton>
              </div>
            </div>
          </section>
        </template>
      </main>
    </template>

    <footer v-if="orderStep === 'review'" class="checkout-screen__footer kiosk-lower-action-zone">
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
import { SUPPORTED_LANGUAGES } from 'shared/constants/index'
import { useAuthStore } from '~/stores/auth.store'
import { useCartStore } from '~/stores/cart.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useOrderStore } from '~/stores/order.store'
import { useUserStore } from '~/stores/user.store'
import type { Order } from 'shared/types/index'
import { formatCurrency } from '~/utils/formatCurrency'
import { useCookie, useI18n, useNuxtApp, useRouter } from '#imports'

const router = useRouter()
const { $i18n } = useNuxtApp()
const i18n = $i18n as {
  locale: { value: string }
  setLocale?: (locale: string) => Promise<void> | void
}
const authStore = useAuthStore()
const cartStore = useCartStore()
const kioskStore = useKioskStore()
const orderStore = useOrderStore()
const userStore = useUserStore()
const { notifyStaff } = useHelpActions()
const { t, locale } = useI18n()
const languageCookie = useCookie<string>('kiosk-lang')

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
const selectedPaymentMethod = ref<'balance' | 'card'>('balance')

const CARD_TERMINAL_USER_ID = 'card-terminal'

const activeLanguage = computed(() => {
  return SUPPORTED_LANGUAGES.find((lang) => lang.code === (i18n.locale?.value || 'en')) ?? SUPPORTED_LANGUAGES[0]
})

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

  currentOrder.value = {
    id: '',
    userId: scannedUserId.value,
    items: [...cartStore.items],
    subtotal: cartStore.subtotal,
    discounts: [...cartStore.discounts],
    tax: Math.round(cartStore.subtotal * 0.16),
    total: cartStore.total + Math.round(cartStore.subtotal * 0.16),
    paymentMethod: selectedPaymentMethod.value,
    status: 'pending',
    orderNumber: '',
    createdAt: new Date().toISOString(),
  }
}

async function changeLanguage(code: string) {
  if (i18n.setLocale) {
    await i18n.setLocale(code)
  } else {
    i18n.locale.value = code
  }
  languageCookie.value = code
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
  scannedUserId.value = ''
  setDraftPaymentMethod('balance')
  orderStep.value = 'choose'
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

  if (!manualUserId.value.trim()) return

  try {
    await populateCheckoutUser(manualUserId.value.trim())
    orderStep.value = 'review'
  } catch {
    manualLookupError.value = t('auth.manual.userNotFound')
  }
}

function buildCheckoutCart(): import('shared/types/index').Cart {
  return {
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

.checkout-screen__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  min-height: 96px;
  padding:
    calc(var(--kiosk-safe-top) + 16px)
    calc(var(--kiosk-safe-right) + 28px)
    14px
    calc(var(--kiosk-safe-left) + 28px);
  border-bottom: 1px solid rgba(92, 109, 112, 0.14);
  background: rgba(255, 253, 248, 0.94);
  box-shadow: 0 8px 24px rgba(72, 74, 71, 0.07);
  flex-shrink: 0;
  z-index: 20;
}

.checkout-screen__brand {
  display: flex;
  align-items: center;
  gap: 16px;
}

.checkout-screen__logo {
  width: auto;
  height: 64px;
  max-width: 100px;
  object-fit: contain;
}

.checkout-screen__brand span,
.checkout-step__heading span,
.checkout-review__amount span,
.checkout-review__terminal span,
.checkout-screen__footer-total span {
  display: block;
  color: var(--kiosk-ember-strong);
  font-size: 0.78rem;
  font-weight: 1000;
  line-height: 1.1;
  text-transform: uppercase;
}

.checkout-screen__brand h1,
.checkout-step__heading h2,
.checkout-processing h2,
.checkout-success h2,
.checkout-error h2 {
  margin: 4px 0 0;
  color: var(--kiosk-text);
  font-family: var(--kiosk-display-font);
  font-size: clamp(2rem, 4vw, 4.8rem);
  font-weight: 900;
  line-height: 0.88;
  text-transform: uppercase;
}

.checkout-screen__language {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1px solid rgba(92, 109, 112, 0.16);
  border-radius: 999px;
  background: #ffffff;
  box-shadow: var(--kiosk-shadow-soft);
  cursor: pointer;
}

.checkout-screen__progress {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  padding: 14px calc(var(--kiosk-safe-right) + 28px) 10px calc(var(--kiosk-safe-left) + 28px);
  background: rgba(247, 241, 231, 0.94);
  flex-shrink: 0;
}

.checkout-screen__progress-step {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 56px;
  padding: 8px;
  border-radius: 999px;
  background: rgba(255, 253, 248, 0.82);
  color: var(--kiosk-text-muted);
  font-size: 0.82rem;
  font-weight: 1000;
}

.checkout-screen__progress-step.is-active,
.checkout-screen__progress-step.is-done {
  background: var(--kiosk-ember);
  color: #ffffff;
  box-shadow: 0 14px 26px rgba(255, 140, 66, 0.2);
}

.checkout-screen__progress-step.is-done {
  background: var(--kiosk-success);
}

.checkout-screen__progress-icon {
  display: inline-flex;
  flex-shrink: 0;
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

.checkout-step {
  min-height: 100%;
}

.checkout-step--center {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 26px;
  text-align: center;
}

.checkout-step__heading {
  max-width: 760px;
}

.checkout-step__heading p,
.checkout-processing p,
.checkout-error p {
  margin: 10px 0 0;
  color: var(--kiosk-text-muted);
  font-size: 1.05rem;
  font-weight: 800;
  line-height: 1.35;
}

.checkout-method-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(190px, 1fr));
  gap: 16px;
  width: min(980px, 100%);
}

.checkout-method-card {
  display: flex;
  min-height: 240px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 28px;
  color: var(--kiosk-text);
  cursor: pointer;
  transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.2s ease;
}

.checkout-method-card:hover {
  transform: translateY(-3px);
  border-color: rgba(255, 140, 66, 0.42);
}

.checkout-method-card__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 84px;
  height: 84px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.76);
}

.checkout-method-card strong {
  font-size: 1.42rem;
  font-weight: 1000;
  line-height: 1.1;
}

.checkout-method-card span:last-child {
  color: var(--kiosk-text-muted);
  font-size: 0.92rem;
  font-weight: 800;
  line-height: 1.35;
}

.checkout-manual-card {
  display: grid;
  gap: 12px;
  width: min(520px, 100%);
  padding: 22px;
  text-align: left;
}

.checkout-manual-card label {
  color: var(--kiosk-text-muted);
  font-size: 0.78rem;
  font-weight: 1000;
  text-transform: uppercase;
}

.checkout-screen__error-text {
  margin: 0;
  color: var(--kiosk-danger);
  font-weight: 900;
}

.checkout-screen__button-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}

.checkout-review {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(320px, 0.92fr);
  align-items: stretch;
  gap: 18px;
  min-height: 100%;
}

.checkout-review__payment,
.checkout-review__summary {
  padding: clamp(20px, 3vw, 34px);
}

.checkout-review__payment {
  display: grid;
  align-content: center;
  gap: 28px;
  overflow: hidden;
}

.checkout-review__terminal {
  display: flex;
  align-items: center;
  gap: 20px;
}

.checkout-review__terminal-icon {
  width: 108px;
  height: 108px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.78);
}

.checkout-review__terminal strong {
  display: block;
  margin-top: 6px;
  color: var(--kiosk-text);
  font-size: clamp(1.6rem, 2.4vw, 2.4rem);
  font-weight: 1000;
  line-height: 1;
}

.checkout-review__amount strong {
  display: block;
  margin-top: 10px;
  color: var(--kiosk-ember-strong);
  font-family: var(--kiosk-display-font);
  font-size: clamp(6rem, 11vw, 12rem);
  font-weight: 900;
  line-height: 0.82;
}

.checkout-review__payment-options {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.checkout-review__payment-options span {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 64px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.68);
  color: var(--kiosk-text);
  font-weight: 1000;
}

.checkout-review__summary {
  display: flex;
  min-height: 0;
  flex-direction: column;
  gap: 16px;
}

.checkout-review__summary-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.checkout-review__summary-head span {
  color: var(--kiosk-text-muted);
  font-size: 0.78rem;
  font-weight: 1000;
  text-transform: uppercase;
}

.checkout-review__summary-head strong {
  color: var(--kiosk-text);
  font-size: 1.2rem;
  font-weight: 1000;
}

.checkout-review__items {
  display: flex;
  max-height: 36vh;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
  padding-right: 2px;
}

.checkout-review__item {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  padding: 10px;
  border-radius: 8px;
  background: rgba(92, 109, 112, 0.07);
}

.checkout-review__item img {
  width: 72px;
  height: 72px;
  border-radius: 8px;
  object-fit: cover;
}

.checkout-review__item strong,
.checkout-review__item span {
  display: block;
}

.checkout-review__item strong {
  overflow: hidden;
  color: var(--kiosk-text);
  font-weight: 1000;
  line-height: 1.1;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.checkout-review__item span {
  margin-top: 4px;
  color: var(--kiosk-text-muted);
  font-size: 0.82rem;
  font-weight: 800;
}

.checkout-review__item b {
  color: var(--kiosk-text);
  font-weight: 1000;
}

.checkout-review__totals {
  display: grid;
  gap: 9px;
  margin: 0;
  padding: 16px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.72);
}

.checkout-review__totals div,
.checkout-review__balance div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.checkout-review__totals dt,
.checkout-review__totals dd {
  margin: 0;
  color: var(--kiosk-text-muted);
  font-weight: 900;
}

.checkout-review__totals dd {
  color: var(--kiosk-text);
}

.checkout-review__totals .is-discount dt,
.checkout-review__totals .is-discount dd {
  color: var(--kiosk-success);
}

.checkout-review__totals .is-total {
  padding-top: 10px;
  border-top: 1px dashed rgba(92, 109, 112, 0.24);
}

.checkout-review__totals .is-total dt,
.checkout-review__totals .is-total dd {
  color: var(--kiosk-text);
  font-size: 1.04rem;
  font-weight: 1000;
}

.checkout-review__totals .is-total dd {
  color: var(--kiosk-ember-strong);
  font-family: var(--kiosk-display-font);
  font-size: 2.2rem;
  line-height: 0.9;
}

.checkout-review__balance {
  display: grid;
  gap: 9px;
  margin-top: auto;
  padding: 16px;
  border-radius: 8px;
  background: rgba(86, 163, 166, 0.12);
}

.checkout-review__balance.is-low {
  background: rgba(213, 0, 0, 0.1);
}

.checkout-review__balance span,
.checkout-review__balance strong {
  display: block;
  color: var(--kiosk-text-muted);
  font-size: 0.86rem;
  font-weight: 900;
}

.checkout-review__balance strong {
  color: var(--kiosk-text);
  font-size: 1rem;
}

.checkout-review__terminal-note {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: auto;
  padding: 16px;
  border: 1px solid rgba(20, 110, 104, 0.18);
  border-radius: 8px;
  background: rgba(20, 110, 104, 0.08);
}

.checkout-review__terminal-note strong,
.checkout-review__terminal-note span {
  display: block;
}

.checkout-review__terminal-note strong {
  color: var(--kiosk-text);
  font-weight: 1000;
}

.checkout-review__terminal-note span {
  margin-top: 3px;
  color: var(--kiosk-text-muted);
  font-size: 0.84rem;
  font-weight: 800;
}

.checkout-pin-amount {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  padding: 16px 22px;
}

.checkout-pin-amount span {
  color: var(--kiosk-text-muted);
  font-size: 0.78rem;
  font-weight: 1000;
  text-transform: uppercase;
}

.checkout-pin-amount strong {
  color: var(--kiosk-ember-strong);
  font-family: var(--kiosk-display-font);
  font-size: 2.6rem;
  font-weight: 900;
  line-height: 0.9;
}

.checkout-processing,
.checkout-success,
.checkout-error {
  display: flex;
  width: min(620px, 100%);
  flex-direction: column;
  align-items: center;
  gap: 16px;
  text-align: center;
}

.checkout-processing__mark,
.checkout-success__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 132px;
  height: 132px;
  border-radius: 999px;
  background: rgba(255, 140, 66, 0.12);
}

.checkout-success__icon {
  background: rgba(45, 159, 99, 0.13);
}

.checkout-processing__bar {
  width: min(420px, 100%);
  height: 12px;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(92, 109, 112, 0.14);
}

.checkout-processing__bar span {
  display: block;
  width: 46%;
  height: 100%;
  border-radius: inherit;
  background: var(--kiosk-ember);
  animation: checkout-progress 1.3s ease-in-out infinite alternate;
}

.checkout-success h2 {
  color: var(--kiosk-success);
}

.checkout-success p {
  margin: 0;
  color: var(--kiosk-text);
  font-size: 1.6rem;
  font-weight: 1000;
}

.checkout-success span {
  color: var(--kiosk-text-muted);
  font-weight: 900;
}

.checkout-error {
  padding: 32px;
}

.checkout-error h2 {
  color: var(--kiosk-danger);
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

@keyframes checkout-progress {
  from {
    transform: translateX(-20%);
  }
  to {
    transform: translateX(120%);
  }
}

:global(html.layout-stack) .checkout-screen__header,
:global(html.viewport-phone) .checkout-screen__header,
:global(html.viewport-compact) .checkout-screen__header {
  padding-inline: calc(var(--kiosk-safe-left) + 14px) calc(var(--kiosk-safe-right) + 14px);
}

:global(html.layout-stack) .checkout-screen__brand h1 {
  display: none;
}

:global(html.layout-stack) .checkout-screen__logo {
  height: 54px;
}

:global(html.layout-stack) .checkout-screen__progress {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  padding-inline: calc(var(--kiosk-safe-left) + 14px) calc(var(--kiosk-safe-right) + 14px);
}

:global(html.layout-stack) .checkout-screen__main {
  padding-inline: calc(var(--kiosk-safe-left) + 14px) calc(var(--kiosk-safe-right) + 14px);
}

:global(html.layout-stack) .checkout-method-grid,
:global(html.viewport-phone) .checkout-method-grid,
:global(html.viewport-compact) .checkout-method-grid,
:global(html.layout-stack) .checkout-review {
  grid-template-columns: 1fr;
}

:global(html.layout-stack) .checkout-review__amount strong {
  font-size: clamp(4rem, 18vw, 7rem);
}

:global(html.layout-stack) .checkout-review__payment-options {
  grid-template-columns: 1fr;
}

:global(html.layout-stack) .checkout-review__item {
  grid-template-columns: 64px minmax(0, 1fr);
}

:global(html.layout-stack) .checkout-review__item b {
  grid-column: 2;
}

/* NFC Animation Rings */
.kiosk-nfc-rings {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.kiosk-nfc-rings::before,
.kiosk-nfc-rings::after {
  content: '';
  position: absolute;
  border-radius: 50%;
  border: 2px solid var(--kiosk-ember);
  animation: nfc-ring 2s ease-out infinite;
}

.kiosk-nfc-rings::before {
  width: 140%;
  height: 140%;
  animation-delay: 0s;
}

.kiosk-nfc-rings::after {
  width: 180%;
  height: 180%;
  animation-delay: 0.5s;
  opacity: 0.5;
}

@keyframes nfc-ring {
  0% {
    transform: scale(0.8);
    opacity: 0.8;
  }
  100% {
    transform: scale(1.3);
    opacity: 0;
  }
}

/* Enhanced Processing Animation */
.checkout-processing__mark {
  position: relative;
}

.checkout-processing__mark::before {
  content: '';
  position: absolute;
  inset: -20px;
  border-radius: 50%;
  border: 3px solid var(--kiosk-ember);
  animation: processing-pulse 1.5s ease-in-out infinite;
}

@keyframes processing-pulse {
  0%, 100% {
    transform: scale(1);
    opacity: 0.4;
  }
  50% {
    transform: scale(1.1);
    opacity: 0.1;
  }
}

/* Success Confetti Effect */
.checkout-success {
  position: relative;
  overflow: visible;
}

.checkout-success::before {
  content: '';
  position: absolute;
  inset: -50px;
  background: 
    radial-gradient(circle at 20% 30%, rgba(255, 242, 117, 0.4) 2px, transparent 2px),
    radial-gradient(circle at 80% 20%, rgba(255, 140, 66, 0.4) 3px, transparent 3px),
    radial-gradient(circle at 40% 80%, rgba(86, 163, 166, 0.4) 2px, transparent 2px),
    radial-gradient(circle at 70% 70%, rgba(255, 242, 117, 0.4) 2px, transparent 2px),
    radial-gradient(circle at 10% 60%, rgba(255, 140, 66, 0.4) 3px, transparent 3px);
  animation: confetti-fade 2s ease-out forwards;
  pointer-events: none;
}

@keyframes confetti-fade {
  0% {
    opacity: 1;
    transform: scale(0.8);
  }
  100% {
    opacity: 0;
    transform: scale(1.2);
  }
}

:global(html.layout-stack) .checkout-screen__footer,
:global(html.viewport-phone) .checkout-screen__footer,
:global(html.viewport-compact) .checkout-screen__footer {
  align-items: stretch;
  flex-direction: column;
  padding-inline: calc(var(--kiosk-safe-left) + 14px) calc(var(--kiosk-safe-right) + 14px);
}

:global(html.layout-stack) .checkout-screen__footer-total {
  margin-left: 0;
  text-align: left;
}
</style>
