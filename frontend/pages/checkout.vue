<template>
  <div class="w-full h-full m-0 p-0 flex flex-col overflow-hidden bg-[#f7f1e7]" @click="kioskStore.heartbeat()">

    <!-- ═══════════ HEADER (hidden during face scan) ═══════════ -->
    <header v-if="orderStep !== 'face'" class="h-20 flex-shrink-0 flex items-center justify-between px-4 border-b border-[#d1c5b4]/60 bg-white/95">
      <NuxtImg
        src="/LOGO.png"
        alt="Logo"
        class="h-14 w-auto object-contain"
      />
      <ClientOnly>
        <el-dropdown trigger="click" @command="changeLanguage">
          <button
            type="button"
            class="flex items-center gap-2 pl-3 pr-2 py-2 rounded-full bg-white/90 border border-[#d1c5b4]/80 shadow-sm
                   transition-colors hover:border-[#146e68]/30"
          >
            <FlagIcon :country-code="activeLanguage.flag" :size="26" />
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
          <div class="w-12 h-12" />
        </template>
      </ClientOnly>
    </header>

    <!-- ═══════════ STEPPER ═══════════ -->
    <div v-if="showStepper" class="flex-shrink-0 px-4 md:px-6 pt-3 pb-1 bg-[#f7f1e7]">
      <el-steps :active="checkoutActiveStep" finish-status="success" class="max-w-sm mx-auto" size="small" :align-center="true">
        <el-step
          v-for="stage in checkoutStages"
          :key="stage.key"
          :title="stage.label"
        >
          <template #icon>
            <KioskIcon :name="stage.icon" size="sm" />
          </template>
        </el-step>
      </el-steps>
    </div>

    <!-- ═══════════ MAIN CONTENT ═══════════ -->
    <!-- Face Scan (full-screen takeover) -->
    <FaceScanInterface
      v-if="orderStep === 'face'"
      :state="faceState"
      @scanned="onCheckoutFaceScanned"
      @cancel="orderStep = 'choose'"
      @staff-help="helpVisible = true"
    />

    <template v-else>
      <div class="flex-1 min-h-0 overflow-y-auto px-4 md:px-6 pb-4 pt-3">

        <!-- Loading -->
        <div v-if="loading" class="flex items-center justify-center min-h-full">
          <div class="w-full max-w-md">
            <el-skeleton :rows="6" animated />
          </div>
        </div>

        <template v-else-if="currentOrder">

          <!-- ─── Step: Choose Auth Method ─── -->
          <div v-if="orderStep === 'choose'" class="flex flex-col items-center justify-center min-h-full gap-6">
            <div class="text-center">
              <h2 class="text-2xl font-black text-[#171511]">{{ t('auth.choose.heading') }}</h2>
              <p class="text-[#66635c] font-bold mt-2">{{ t('auth.choose.subtitle') }}</p>
            </div>
            <div class="grid grid-cols-2 gap-4 w-full max-w-md">
              <button
                class="flex flex-col items-center gap-3 p-8 rounded-3xl border-2 border-[#d1c5b4]/90 bg-white/95
                       shadow-sm hover:shadow-lg hover:-translate-y-1 hover:border-[#146e68]/30
                       transition-all duration-200"
                @click="goToFace"
              >
                <KioskIcon name="face" size="lg" tone="accent" :filled="true" />
                <strong class="text-lg font-black text-[#171511]">{{ t('auth.choose.faceLabel') }}</strong>
                <span class="text-sm font-bold text-[#66635c] text-center">{{ t('auth.choose.faceDesc') }}</span>
              </button>
              <button
                class="flex flex-col items-center gap-3 p-8 rounded-3xl border-2 border-[#d1c5b4]/90 bg-white/95
                       shadow-sm hover:shadow-lg hover:-translate-y-1 hover:border-[#146e68]/30
                       transition-all duration-200"
                @click="goToManual"
              >
                <KioskIcon name="badge" size="lg" tone="steel" :filled="true" />
                <strong class="text-lg font-black text-[#171511]">{{ t('auth.choose.manualLabel') }}</strong>
                <span class="text-sm font-bold text-[#66635c] text-center">{{ t('auth.choose.manualDesc') }}</span>
              </button>
            </div>
            <button
              class="flex items-center gap-2 text-[#66635c] font-bold hover:text-[#146e68] transition-colors mt-2"
              @click="router.push('/menu')"
            >
              <KioskIcon name="arrow_back" size="sm" tone="inherit" />
              {{ t('common.back') }}
            </button>
          </div>

          <!-- ─── Step: Manual ID ─── -->
          <div v-else-if="orderStep === 'manual'" class="flex flex-col items-center justify-center min-h-full gap-6">
            <div class="text-center">
              <h2 class="text-2xl font-black text-[#171511]">{{ t('auth.manual.title') }}</h2>
              <p class="text-[#66635c] font-bold mt-2">{{ t('auth.manual.subtitle') }}</p>
            </div>
            <div class="w-full max-w-sm">
              <label class="block text-xs font-black uppercase tracking-widest text-[#948f87] mb-2">{{ t('auth.faceScan.enterId') }}</label>
              <KioskInput
                v-model="manualUserId"
                prefix-icon="badge"
                :placeholder="t('auth.manual.studentIdPlaceholder')"
                :maxlength="24"
                @keyup.enter="lookupCheckoutManualUser"
              />
              <p v-if="manualLookupError" class="mt-3 text-sm font-bold text-[#d85540]">{{ manualLookupError }}</p>
            </div>
            <div class="flex gap-3">
              <button
                class="flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-[#66635c] border border-[#d1c5b4]/80
                       hover:bg-[#e8e2d8] transition-colors"
                @click="orderStep = 'choose'"
              >
                <KioskIcon name="arrow_back" size="sm" tone="inherit" />
                {{ t('common.back') }}
              </button>
              <button
                class="flex items-center gap-2 px-8 py-3 rounded-2xl font-bold text-white bg-[#146e68]
                       hover:bg-[#0f5a55] transition-colors disabled:opacity-40"
                :disabled="!manualUserId.trim()"
                @click="lookupCheckoutManualUser"
              >
                {{ t('auth.manual.continue') }}
                <KioskIcon name="arrow_forward" size="sm" tone="white" />
              </button>
            </div>
          </div>

          <!-- ─── Step: Review (Two-Panel Layout) ─── -->
          <div v-else-if="orderStep === 'review'" class="flex flex-col lg:flex-row gap-4 h-full">
            <!-- Left Panel: Order Total & Breakdown -->
            <div class="flex-1 flex flex-col gap-4">
              <div class="flex-1 bg-white/95 rounded-3xl border border-[#d1c5b4]/70 shadow-sm p-6 md:p-8 flex flex-col items-center justify-center text-center">
                <span class="text-sm font-black uppercase tracking-widest text-[#948f87]">{{ t('checkout.amountDue') }}</span>
                <strong class="text-5xl md:text-6xl font-black text-[#171511] mt-2 leading-none">
                  {{ formatCurrency(currentOrder.total) }}
                </strong>
              </div>

              <div class="bg-white/95 rounded-3xl border border-[#d1c5b4]/70 shadow-sm p-5 md:p-6">
                <div class="space-y-3">
                  <div class="flex items-center justify-between text-sm font-bold text-[#66635c]">
                    <span>{{ t('cart.subtotal') }}</span>
                    <span class="tabular-nums">{{ formatCurrency(currentOrder.subtotal) }}</span>
                  </div>
                  <div v-if="currentOrder.discounts?.length" class="flex items-center justify-between text-sm font-bold text-[#2d9f63]">
                    <span>{{ t('cart.discount') }}</span>
                    <span class="tabular-nums">-{{ formatCurrency(currentOrder.subtotal) }}</span>
                  </div>
                  <div class="flex items-center justify-between text-sm font-bold text-[#66635c]">
                    <span>{{ t('cart.tax') }}</span>
                    <span class="tabular-nums">{{ formatCurrency(currentOrder.tax) }}</span>
                  </div>
                  <div class="border-t border-[#d1c5b4]/60 pt-3 flex items-center justify-between font-black text-base text-[#171511]">
                    <span>{{ t('cart.total') }}</span>
                    <span class="tabular-nums text-[#146e68]">{{ formatCurrency(currentOrder.total) }}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Right Panel: Balance Preview + Cart List -->
            <div class="w-full lg:w-80 flex-shrink-0 flex flex-col gap-4">
              <div class="bg-white/95 rounded-3xl border border-[#d1c5b4]/70 shadow-sm p-5">
                <h3 class="text-xs font-black uppercase tracking-widest text-[#948f87] mb-4">{{ t('payment.title') }}</h3>
                <div class="space-y-3">
                  <div class="flex items-center justify-between">
                    <span class="text-sm font-bold text-[#66635c]">{{ t('payment.balance') }}</span>
                    <strong class="text-base font-black text-[#171511] tabular-nums">{{ formatCurrency(userStore.balance) }}</strong>
                  </div>
                  <div class="flex items-center justify-between">
                    <span class="text-sm font-bold text-[#d85540]">{{ t('checkout.amountDue') }}</span>
                    <strong class="text-base font-black text-[#d85540] tabular-nums">-{{ formatCurrency(currentOrder.total) }}</strong>
                  </div>
                  <div class="border-t border-[#d1c5b4]/60 pt-3 flex items-center justify-between">
                    <span class="text-sm font-bold text-[#66635c]">{{ t('checkout.projectedBalance') }}</span>
                    <strong
                      class="text-base font-black tabular-nums"
                      :class="canCoverPayment ? 'text-[#146e68]' : 'text-[#d85540]'"
                    >
                      {{ formatCurrency(projectedRemainingBalance) }}
                    </strong>
                  </div>
                </div>
              </div>

              <div class="bg-white/95 rounded-3xl border border-[#d1c5b4]/70 shadow-sm p-5 flex-1 flex flex-col min-h-0">
                <h3 class="text-xs font-black uppercase tracking-widest text-[#948f87] mb-3">{{ t('cart.title') }}</h3>
                <div class="flex-1 overflow-y-auto max-h-[240px] space-y-2">
                  <div
                    v-for="item in currentOrder.items"
                    :key="item.productId"
                    class="flex items-center justify-between py-2 border-b border-[#d1c5b4]/30 last:border-0"
                  >
                    <div class="flex items-center gap-2 min-w-0">
                      <span class="text-sm font-bold text-[#66635c] shrink-0">x{{ item.quantity }}</span>
                      <span class="text-sm font-bold text-[#171511] truncate">{{ item.name[locale] || item.name['en'] }}</span>
                    </div>
                    <span class="text-sm font-black text-[#171511] tabular-nums shrink-0 ml-2">{{ formatCurrency(item.unitPrice * item.quantity) }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- ─── Step: PIN Entry ─── -->
          <div v-else-if="orderStep === 'pin'" class="flex flex-col items-center justify-center min-h-full gap-5">
            <div class="text-center">
              <el-tag>{{ t('checkout.steps.verify') }}</el-tag>
              <h2 class="text-2xl font-black text-[#171511] mt-2">{{ t('checkout.verifyPin') }}</h2>
              <p class="text-[#66635c] font-bold mt-1">{{ t('checkout.verifyHint') }}</p>
            </div>
            <div class="bg-white/95 rounded-3xl border border-[#d1c5b4]/70 shadow-sm px-8 py-4 flex items-center gap-3">
              <span class="text-sm font-black uppercase tracking-widest text-[#948f87]">{{ t('checkout.amountDue') }}</span>
              <strong class="text-2xl font-black text-[#146e68] tabular-nums">{{ formatCurrency(currentOrder.total) }}</strong>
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

          <!-- ─── Step: Processing ─── -->
          <div v-else-if="orderStep === 'processing'" class="flex flex-col items-center justify-center min-h-full gap-5">
            <div class="flex items-center justify-center w-28 h-28 rounded-[32px] bg-[#e59d4f]/15">
              <KioskIcon name="autorenew" size="xl" tone="accent" :filled="true" class="animate-spin" />
            </div>
            <h2 class="text-2xl font-black text-[#171511]">{{ t('checkout.processing') }}</h2>
            <p class="text-[#66635c] font-bold">{{ t('checkout.processingHint', { amount: formatCurrency(currentOrder.total) }) }}</p>
          </div>

          <!-- ─── Step: Success ─── -->
          <div v-else-if="orderStep === 'success'" class="flex flex-col items-center justify-center min-h-full gap-5">
            <div class="flex items-center justify-center w-28 h-28 rounded-[32px] bg-[#2d9f63]/15">
              <KioskIcon name="check_circle" size="xl" tone="success" :filled="true" />
            </div>
            <h2 class="text-3xl font-black text-[#2d9f63]">{{ t('checkout.success') }}</h2>
            <p class="text-xl font-black text-[#146e68]">{{ t('checkout.orderNumber', { number: orderStore.orderNumber || 'N/A' }) }}</p>
            <p class="text-[#66635c] font-bold">{{ t('checkout.remainingBalance', { balance: formatCurrency(userStore.balance) }) }}</p>
            <button
              class="bg-[#146e68] hover:bg-[#0f5a55] text-white text-xl font-bold px-12 py-4 rounded-2xl shadow-lg transition-colors"
              @click="router.push('/confirmation')"
            >
              {{ t('checkout.done') }}
            </button>
          </div>

          <!-- ─── Step: Error ─── -->
          <div v-else-if="orderStep === 'error'" class="flex flex-col items-center justify-center min-h-full gap-5">
            <div class="flex items-center justify-center w-28 h-28 rounded-[32px] bg-[#d85540]/15">
              <KioskIcon name="warning" size="xl" tone="danger" :filled="true" />
            </div>
            <h2 class="text-2xl font-black text-[#d85540]">{{ t('common.error') }}</h2>
            <p class="text-[#66635c] font-bold text-center max-w-sm">{{ checkoutError || t('checkout.retryHint') }}</p>
            <div class="flex gap-3">
              <button
                class="flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-[#66635c] border border-[#d1c5b4]/80
                       hover:bg-[#e8e2d8] transition-colors"
                @click="router.push('/menu')"
              >
                <KioskIcon name="restaurant_menu" size="sm" tone="inherit" />
                {{ t('cart.addMore') }}
              </button>
              <button
                class="flex items-center gap-2 px-8 py-3 rounded-2xl font-bold text-white bg-[#146e68]
                       hover:bg-[#0f5a55] transition-colors"
                @click="orderStep = 'choose'"
              >
                <KioskIcon name="replay" size="sm" tone="white" />
                {{ t('common.retry') }}
              </button>
            </div>
          </div>

        </template>
      </div>
    </template>

    <!-- ═══════════ STICKY BOTTOM BAR (Review only) ═══════════ -->
    <footer
      v-if="orderStep === 'review'"
      class="flex-shrink-0 bg-white/98 border-t border-[#d1c5b4]/80 shadow-[0_-8px_30px_rgba(24,23,19,0.1)]
             flex items-center justify-between px-4 md:px-6 py-3"
    >
      <button
        class="flex items-center gap-2 px-5 py-3 rounded-2xl font-bold text-[#66635c] border border-[#d1c5b4]/80
               hover:bg-[#e8e2d8] transition-colors"
        @click="orderStep = 'choose'"
      >
        <KioskIcon name="arrow_back" size="sm" tone="inherit" />
        {{ t('common.back') }}
      </button>

      <div class="flex items-center gap-4">
        <div class="text-right">
          <span class="block text-xs font-black uppercase tracking-widest text-[#948f87]">{{ t('cart.total') }}</span>
          <strong class="text-2xl font-black text-[#ffbc0d] tabular-nums">{{ formatCurrency(currentOrder?.total ?? 0) }}</strong>
        </div>
        <button
          class="bg-[#da291c] hover:bg-[#b82216] active:bg-[#a31e13] text-white text-xl font-bold px-10 py-4 rounded-2xl
                 shadow-lg transition-all duration-200 active:scale-[0.98] flex items-center gap-3"
          @click="orderStep = 'pin'"
        >
          <KioskIcon name="lock" size="md" tone="white" />
          {{ t('checkout.confirmAndPay') }}
        </button>
      </div>
    </footer>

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
    paymentMethod: 'balance',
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
  if (!currentOrder.value || !scannedUserId.value) return

  orderStep.value = 'processing'
  checkoutError.value = ''

  try {
    await authStore.login(scannedUserId.value, pin)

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

    const order = await orderStore.createOrder(scannedUserId.value, cart)
    currentOrder.value = order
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
