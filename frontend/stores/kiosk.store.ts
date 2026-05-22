import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useKioskStore = defineStore('kiosk', () => {
  const idleTimer = ref<ReturnType<typeof setTimeout> | null>(null)
  const sessionRemaining = ref<number>(60)
  const isFullscreen = ref<boolean>(false)
  const isIdle = ref<boolean>(false)
  const currentScreen = ref<string>('welcome')

  function startIdleTimer() {
    clearIdleTimer()
    isIdle.value = false
    idleTimer.value = setTimeout(() => {
      isIdle.value = true
    }, 60000)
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

  function navigateTo(screen: string) {
    currentScreen.value = screen
  }

  function goBack() {
  }

  function setSessionRemaining(seconds: number) {
    sessionRemaining.value = seconds
  }

  function heartbeat() {
    resetIdleTimer()
    isIdle.value = false
  }

  const shouldShowSessionWarning = computed(() => {
    return sessionRemaining.value < 10 && sessionRemaining.value > 0
  })

  const isSessionExpired = computed(() => {
    return sessionRemaining.value <= 0
  })

  return {
    idleTimer,
    sessionRemaining,
    isFullscreen,
    isIdle,
    currentScreen,
    startIdleTimer,
    resetIdleTimer,
    clearIdleTimer,
    enterFullscreen,
    exitFullscreen,
    navigateTo,
    goBack,
    setSessionRemaining,
    heartbeat,
    shouldShowSessionWarning,
    isSessionExpired,
  }
})
