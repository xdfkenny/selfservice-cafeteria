<template>
  <header class="bg-primary text-white px-8 py-4">
    <div class="kiosk-container flex items-center justify-between">
      <div class="flex items-center gap-4">
        <NuxtLink
          to="/home"
          class="text-2xl font-bold font-heading select-none"
          @mousedown="startLongPress"
          @mouseup="cancelLongPress"
          @mouseleave="cancelLongPress"
          @touchstart="startLongPress"
          @touchend="cancelLongPress"
        >
          Cafetines Meriandes
        </NuxtLink>
      </div>

      <div class="flex items-center gap-6">
        <div v-if="authStore.isAuthenticated" class="flex items-center gap-4">
          <div class="text-right">
            <p class="text-sm opacity-90">{{ authStore.user?.name }}</p>
            <p class="text-lg font-bold">Bs. {{ userStore.balance.toLocaleString() }}</p>
          </div>

          <button
            @click="cartStore.toggleCart"
            class="relative bg-white/20 hover:bg-white/30 p-3 rounded-xl transition-all touch-target"
          >
            🛒
            <span
              v-if="cartStore.itemCount > 0"
              class="absolute -top-2 -right-2 bg-secondary text-white text-sm font-bold w-6 h-6 rounded-full flex items-center justify-center"
            >
              {{ cartStore.itemCount }}
            </span>
          </button>
        </div>

        <button
          @click="kioskStore.toggleHelp"
          class="bg-white/20 hover:bg-white/30 p-3 rounded-xl transition-all touch-target"
        >
          ❓
        </button>

        <div class="relative">
          <button
            @click="showLangMenu = !showLangMenu"
            class="bg-white/20 hover:bg-white/30 px-4 py-3 rounded-xl transition-all touch-target"
          >
            {{ locale.toUpperCase() }}
          </button>

          <div
            v-if="showLangMenu"
            class="absolute right-0 top-full mt-2 bg-surface rounded-xl shadow-lg overflow-hidden z-50"
          >
            <button
              v-for="lang in ['en', 'es', 'zh', 'fr']"
              :key="lang"
              @click="changeLang(lang)"
              class="block w-full px-6 py-3 text-left hover:bg-primary hover:text-white transition-all touch-target"
            >
              {{ lang.toUpperCase() }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="authStore.isAuthenticated && timeLeft > 0 && timeLeft <= 30"
      class="bg-danger text-white text-center py-2 text-sm"
    >
      {{ $t('sessionExpiring', { seconds: timeLeft }) }}
    </div>

    <div
      v-if="showStaffModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      @click="showStaffModal = false"
    >
      <div class="bg-surface rounded-2xl p-8 max-w-sm w-full mx-4" @click.stop>
        <h2 class="text-2xl font-bold text-primary mb-4">{{ $t('staffLogin') }}</h2>
        <p class="text-muted mb-4">{{ $t('staffPin') }}</p>
        <input
          v-model="staffPin"
          type="password"
          maxlength="4"
          class="w-full bg-background border border-border rounded-xl px-4 py-3 text-center text-2xl tracking-widest mb-4"
          :placeholder="$t('pinPlaceholder')"
          @keyup.enter="verifyStaffPin"
        />
        <button
          @click="verifyStaffPin"
          class="w-full bg-primary text-white py-3 rounded-xl font-bold touch-target"
        >
          {{ $t('verify') }}
        </button>
        <button
          @click="showStaffModal = false"
          class="w-full mt-2 bg-border text-text py-3 rounded-xl font-bold touch-target"
        >
          {{ $t('cancel') }}
        </button>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { idleTimeout } from '~/stores/kiosk.store'

const authStore = useAuthStore()
const userStore = useUserStore()
const cartStore = useCartStore()
const kioskStore = useKioskStore()
const { locale, setLocale, t } = useI18n()

const showLangMenu = ref(false)
const timeLeft = ref(0)
const showStaffModal = ref(false)
const staffPin = ref('')

let timer: ReturnType<typeof setInterval>
let longPressTimer: ReturnType<typeof setTimeout> | null = null

onMounted(() => {
  timer = setInterval(() => {
    if (authStore.isAuthenticated) {
      const remaining = Math.floor(
        (idleTimeout - (Date.now() - kioskStore.lastActivity)) / 1000
      )
      timeLeft.value = Math.max(0, remaining)
    } else {
      timeLeft.value = 0
    }
  }, 1000)
})

onUnmounted(() => {
  clearInterval(timer)
  if (longPressTimer) {
    clearTimeout(longPressTimer)
  }
})

async function changeLang(lang: string) {
  await setLocale(lang)
  showLangMenu.value = false
}

function startLongPress() {
  longPressTimer = setTimeout(() => {
    showStaffModal.value = true
  }, 3000)
}

function cancelLongPress() {
  if (longPressTimer) {
    clearTimeout(longPressTimer)
    longPressTimer = null
  }
}

function verifyStaffPin() {
  // Hardcoded staff PIN for demo purposes
  if (staffPin.value === '9999') {
    const expiry = new Date()
    expiry.setMinutes(expiry.getMinutes() + 30)

    authStore.user.value = {
      id: 'staff-1',
      name: 'Staff Admin',
      email: 'staff@meriandes.edu',
      grade: 'Staff',
      photo: '/images/avatars/avatar-staff.svg',
      balance: 0,
      pinHash: '',
      faceDescriptor: [],
      dietaryPreferences: [],
      allergies: [],
      language: 'en',
      isScholarship: false,
      isStaff: true,
      createdAt: new Date()
    }

    authStore.session.value = {
      token: `staff-jwt-${Date.now()}`,
      userId: 'staff-1',
      expiresAt: expiry,
      lastActivity: new Date()
    }

    authStore.pinAttempts.value = 0
    authStore.isLocked.value = false

    showStaffModal.value = false
    staffPin.value = ''
    navigateTo('/admin')
  } else {
    authStore.pinAttempts.value++
    alert(t('invalidPin'))
  }
}
</script>
