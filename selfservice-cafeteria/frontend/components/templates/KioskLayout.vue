<template>
  <div
    class="kiosk-layout w-full h-screen flex flex-col overflow-hidden"
    :class="{ 'no-scroll': isModalOpen }"
  >
    <header class="kiosk-header fixed top-0 left-0 right-0 z-50 bg-primary text-white">
      <div class="flex items-center justify-between px-6 py-3">
        <div class="flex items-center gap-4">
          <div class="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center text-xl">🏫</div>
          <NuxtLink to="/" class="text-xl font-bold">Cafetines Meriandes</NuxtLink>
        </div>

        <div class="flex items-center gap-4">
          <div v-if="authStore.isAuthenticated && authStore.user" class="flex items-center gap-3">
            <img
              :src="authStore.user.photo"
              :alt="authStore.user.name"
              class="w-10 h-10 rounded-full object-cover border-2 border-white"
            />
            <div class="text-right">
              <p class="text-sm font-bold">{{ authStore.user.name }}</p>
              <p class="text-xs opacity-80">{{ formatPrice(userStore.balance) }}</p>
            </div>
          </div>

          <el-button
            v-if="authStore.isAuthenticated"
            circle
            class="relative"
            @click="cartStore.toggleCart"
          >
            <span class="text-xl">🛒</span>
            <el-badge
              v-if="cartStore.itemCount > 0"
              :value="cartStore.itemCount"
              class="absolute -top-2 -right-2"
            />
          </el-button>

          <el-button circle @click="kioskStore.toggleHelp">
            <span class="text-xl">❓</span>
          </el-button>

          <el-dropdown trigger="click">
            <el-button circle>
              {{ locale.toUpperCase() }}
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  v-for="lang in ['en', 'es', 'zh', 'fr']"
                  :key="lang"
                  @click="changeLang(lang)"
                >
                  {{ lang.toUpperCase() }}
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>

      <div
        v-if="authStore.isAuthenticated && sessionWarning"
        class="bg-danger text-white text-center py-1 text-sm"
      >
        {{ $t('sessionExpiring', { seconds: timeLeft }) }}
      </div>
    </header>

    <main class="kiosk-main flex-1 pt-20 pb-16 overflow-y-auto">
      <slot />
    </main>

    <footer class="kiosk-footer fixed bottom-0 left-0 right-0 z-50 bg-surface border-t border-border">
      <div class="flex items-center justify-between px-6 py-3">
        <div class="session-timer flex items-center gap-2">
          <span class="text-sm text-text/60">{{ $t('session') }}:</span>
          <span class="text-sm font-mono">{{ formattedSessionTime }}</span>
        </div>

        <el-button
          type="info"
          size="small"
          @click="kioskStore.toggleHelp"
        >
          {{ $t('needHelp') }}
        </el-button>
      </div>
    </footer>

    <CartPanel />
    <HelpModal v-model="kioskStore.showHelp" />
    <StaffOverlay ref="staffOverlayRef" />
  </div>
</template>

<script setup lang="ts">
import { idleTimeout } from '~/stores/kiosk.store'

const authStore = useAuthStore()
const userStore = useUserStore()
const cartStore = useCartStore()
const kioskStore = useKioskStore()
const { locale, setLocale } = useI18n()
const { formatPrice } = useCurrency()

const staffOverlayRef = ref()
const timeLeft = ref(0)
const isModalOpen = computed(() => cartStore.isOpen || kioskStore.showHelp)

const sessionWarning = computed(() => timeLeft.value > 0 && timeLeft.value <= 30)

const formattedSessionTime = computed(() => {
  if (!authStore.isAuthenticated) return '--:--'
  const minutes = Math.floor(timeLeft.value / 60)
  const seconds = timeLeft.value % 60
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
})

let timer: ReturnType<typeof setInterval> | null = null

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
  if (timer) clearInterval(timer)
})

async function changeLang(lang: string) {
  await setLocale(lang)
}
</script>

<style scoped>
.no-scroll {
  overflow: hidden;
}

.kiosk-main {
  scrollbar-width: thin;
}

.kiosk-main::-webkit-scrollbar {
  width: 6px;
}

.kiosk-main::-webkit-scrollbar-thumb {
  background: var(--el-border-color);
  border-radius: 3px;
}
</style>
