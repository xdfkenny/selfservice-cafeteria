import { ref, computed, onUnmounted } from 'vue'
import { useKioskStore } from '~/stores/kiosk.store'
import { useAuthStore } from '~/stores/auth.store'
import { useUiStore } from '~/stores/ui.store'
import { useRouter } from 'vue-router'

export function useSessionTimer() {
  const kioskStore = useKioskStore()
  const authStore = useAuthStore()

  let intervalId: ReturnType<typeof setInterval> | null = null
  let warningEmitted = false

  function startTimer(seconds: number) {
    stopTimer()
    warningEmitted = false
    kioskStore.setSessionRemaining(seconds)

    intervalId = setInterval(() => {
      const current = kioskStore.sessionRemaining
      if (current <= 0) {
        handleExpiry()
        return
      }

      const newValue = current - 1
      kioskStore.setSessionRemaining(newValue)

      if (newValue <= 10 && !warningEmitted) {
        warningEmitted = true
        const uiStore = useUiStore()
        uiStore.isAudioEnabled = true
      }
    }, 1000)
  }

  function stopTimer() {
    if (intervalId !== null) {
      clearInterval(intervalId)
      intervalId = null
    }
    warningEmitted = false
  }

  function resetTimer(seconds: number = 60) {
    startTimer(seconds)
  }

  function handleExpiry() {
    stopTimer()
    authStore.logout()
    const router = useRouter()
    router.push('/auth')
  }

  onUnmounted(() => {
    stopTimer()
  })

  return {
    startTimer,
    stopTimer,
    resetTimer,
    remaining: computed(() => kioskStore.sessionRemaining),
    isWarning: computed(() => kioskStore.shouldShowSessionWarning),
    isExpired: computed(() => kioskStore.isSessionExpired),
  }
}
