<template>
  <div
    class="w-full h-full m-0 p-0 flex flex-col items-center justify-center overflow-hidden relative"
    :class="activeOrder ? 'bg-gradient-to-b from-[#f0faf4] to-[#e6f5ea]' : 'bg-[#f4ede1]'"
    @click="kioskStore.heartbeat()"
  >
    <div v-if="activeOrder" class="flex flex-col items-center px-6 py-10 w-full max-w-lg mx-auto">
      <div class="flex items-center justify-center w-28 h-28 rounded-[32px] bg-[#2d9f63]/15 mb-6">
        <KioskIcon name="check_circle" size="xl" tone="success" :filled="true" />
      </div>

      <h1 class="font-black text-5xl md:text-6xl text-[#2d9f63] mb-3 text-center leading-none">
        {{ t('success.title') }}
      </h1>

      <p class="text-lg md:text-xl text-[#171511]/80 font-bold mb-8 text-center">
        {{ t('success.subtitle') }}
      </p>

      <div class="bg-white/80 backdrop-blur rounded-2xl px-8 py-4 border border-[#d1c5b4]/50 shadow-sm mb-4">
        <p class="text-2xl md:text-3xl font-black text-[#146e68] tracking-wide">
          {{ t('success.orderNumber', { number: orderNumber }) }}
        </p>
      </div>

      <p class="text-base text-[#66635c] font-bold mb-10">
        {{ t('success.remainingBalance', { balance: formatCurrency(remainingBalance) }) }}
      </p>

      <button
        class="bg-[#146e68] hover:bg-[#0f5a55] active:bg-[#0b4a45] text-white text-xl font-bold px-12 py-4 rounded-2xl shadow-lg transition-all duration-200 active:scale-[0.98] mb-4"
        @click="returnHome"
      >
        {{ t('success.finish') }}
      </button>

      <p class="text-sm text-[#948f87] font-bold tabular-nums">
        {{ t('success.autoReturn', { seconds: countdown }) }}
      </p>
    </div>

    <div v-else class="flex flex-col items-center gap-4 px-6">
      <div class="flex items-center justify-center w-24 h-24 rounded-[28px] bg-[#f0ebe3]">
        <KioskIcon name="receipt_long" size="xl" tone="steel" :filled="true" />
      </div>
      <h2 class="text-2xl font-black text-[#171511]">{{ t('confirmation.emptyTitle') }}</h2>
      <p class="text-[#66635c] font-bold text-center">{{ t('confirmation.emptyBody') }}</p>
      <button
        class="bg-[#146e68] text-white px-8 py-3 rounded-2xl font-bold text-base shadow-md hover:bg-[#0f5a55] transition-colors mt-2"
        @click="router.push('/menu')"
      >
        {{ t('cart.addMore') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { User } from 'shared/types/index'
import { useAuthStore } from '~/stores/auth.store'
import { useCartStore } from '~/stores/cart.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useOrderStore } from '~/stores/order.store'
import { useUserStore } from '~/stores/user.store'
import { formatCurrency } from '~/utils/formatCurrency'
import { useI18n, useRoute, useRouter } from '#imports'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const cartStore = useCartStore()
const kioskStore = useKioskStore()
const orderStore = useOrderStore()
const userStore = useUserStore()
const { t } = useI18n()

const countdown = ref(6)
let countdownTimer: ReturnType<typeof setInterval> | null = null
const receiptUser = ref<User | null>(null)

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

const remainingBalance = computed(() => {
  const order = activeOrder.value
  if (!order) return 0
  if (userStore.profile?.id === order.userId) return userStore.balance
  return activeUser.value?.balance ?? 0
})

function startCountdown() {
  stopCountdown()
  countdown.value = 6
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
  router.push('/')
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
