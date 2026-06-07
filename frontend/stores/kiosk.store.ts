import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export type KioskScreen = 
  | 'attractor'
  | 'welcome'
  | 'menu'
  | 'product-detail'
  | 'cart'
  | 'checkout'
  | 'confirmation'
  | 'timeout'

export type OrderType = 'eat-in' | 'take-away' | 'drive-thru'

export const SESSION_DURATION = 180 // 180 seconds per spec
export const WARNING_THRESHOLD = 30 // 30s warning before expiry
export const CART_PERSISTENCE = 300 // 5 minutes cart persistence

export const useKioskStore = defineStore('kiosk', () => {
  // State
  const idleTimer = ref<ReturnType<typeof setTimeout> | null>(null)
  const sessionTimer = ref<ReturnType<typeof setInterval> | null>(null)
  const sessionRemaining = ref<number>(SESSION_DURATION)
  const isFullscreen = ref<boolean>(false)
  const isIdle = ref<boolean>(false)
  const currentScreen = ref<KioskScreen>('attractor')
  const orderType = ref<OrderType | null>(null)
  const cartPersistedUntil = ref<number | null>(null)
  const isSessionWarningVisible = ref(false)

  // Getters
  const isSessionExpired = computed(() => sessionRemaining.value <= 0)
  const shouldShowSessionWarning = computed(() => {
    return sessionRemaining.value <= WARNING_THRESHOLD && sessionRemaining.value > 0 && !isSessionWarningVisible.value
  })
  const isCartPersisted = computed(() => {
    if (!cartPersistedUntil.value) return false
    return Date.now() < cartPersistedUntil.value
  })

  // Actions
  function startIdleTimer() {
    clearIdleTimer()
    isIdle.value = false
    idleTimer.value = setTimeout(() => {
      isIdle.value = true
      navigateTo('attractor')
    }, SESSION_DURATION * 1000)
  }

  function resetIdleTimer() {
    clearIdleTimer()
    startIdleTimer()
  }

  function clearIdleTimer() {
    if (idleTimer.value !== null) {
      clearTimeout(idleTimer.value)
      idleTimer.value = null
    }
  }

  function startSessionTimer() {
    stopSessionTimer()
    sessionRemaining.value = SESSION_DURATION
    isSessionWarningVisible.value = false

    sessionTimer.value = setInterval(() => {
      sessionRemaining.value--
      if (sessionRemaining.value <= 0) {
        handleSessionExpiry()
      }
    }, 1000)
  }

  function stopSessionTimer() {
    if (sessionTimer.value !== null) {
      clearInterval(sessionTimer.value)
      sessionTimer.value = null
    }
  }

  function resetSessionTimer() {
    startSessionTimer()
  }

  function handleSessionExpiry() {
    stopSessionTimer()
    cartPersistedUntil.value = Date.now() + CART_PERSISTENCE * 1000
    navigateTo('timeout')
  }

  function extendSession() {
    sessionRemaining.value = SESSION_DURATION
    isSessionWarningVisible.value = false
    heartbeat()
  }

  function dismissSessionWarning() {
    isSessionWarningVisible.value = true
    heartbeat()
  }

  function heartbeat() {
    resetIdleTimer()
    resetSessionTimer()
    isIdle.value = false
  }

  function navigateTo(screen: KioskScreen) {
    currentScreen.value = screen
    if (screen !== 'attractor' && screen !== 'timeout') {
      heartbeat()
    }
  }

  function setOrderType(type: OrderType) {
    orderType.value = type
  }

  async function enterFullscreen() {
    try {
      await document.documentElement.requestFullscreen()
      isFullscreen.value = true
    } catch {
      isFullscreen.value = false
    }
  }

  async function exitFullscreen() {
    try {
      await document.exitFullscreen()
      isFullscreen.value = false
    } catch {
      isFullscreen.value = false
    }
  }

  function setSessionRemaining(seconds: number) {
    sessionRemaining.value = seconds
  }

  return {
    // State
    idleTimer,
    sessionTimer,
    sessionRemaining,
    isFullscreen,
    isIdle,
    currentScreen,
    orderType,
    cartPersistedUntil,
    isSessionWarningVisible,

    // Getters
    isSessionExpired,
    shouldShowSessionWarning,
    isCartPersisted,

    // Actions
    startIdleTimer,
    resetIdleTimer,
    clearIdleTimer,
    startSessionTimer,
    stopSessionTimer,
    resetSessionTimer,
    handleSessionExpiry,
    extendSession,
    dismissSessionWarning,
    heartbeat,
    navigateTo,
    setOrderType,
    enterFullscreen,
    exitFullscreen,
    setSessionRemaining,
  }
})
