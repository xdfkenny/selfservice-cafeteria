import { defineStore } from 'pinia'

export const idleTimeout = 60000

export const useKioskStore = defineStore('kiosk', () => {
  const isIdle = ref(true)
  const lastActivity = ref(Date.now())
  const showHelp = ref(false)

  const timeSinceActivity = computed(() => Date.now() - lastActivity.value)
  const isTimedOut = computed(() => timeSinceActivity.value > idleTimeout)

  function resetIdleTimer() {
    lastActivity.value = Date.now()
    isIdle.value = false
  }

  function setIdle() {
    isIdle.value = true
  }

  function toggleHelp() {
    showHelp.value = !showHelp.value
  }

  function checkIdleTimeout(): boolean {
    return timeSinceActivity.value > idleTimeout
  }

  function logoutIfIdle(): boolean {
    if (checkIdleTimeout()) {
      const authStore = useAuthStore()
      authStore.logout()
      return true
    }
    return false
  }

  return {
    isIdle,
    lastActivity,
    showHelp,
    timeSinceActivity,
    isTimedOut,
    resetIdleTimer,
    setIdle,
    toggleHelp,
    checkIdleTimeout,
    logoutIfIdle
  }
})
