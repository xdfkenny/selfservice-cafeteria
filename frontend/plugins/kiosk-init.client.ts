import { watch } from 'vue'
import { defineNuxtPlugin, navigateTo, useAuthStore, useCartStore, useKioskStore, useOrderStore } from '#imports'

export default defineNuxtPlugin({
  name: 'kiosk-init',
  enforce: 'post',
  setup() {
    let sessionTimer: ReturnType<typeof setInterval> | null = null
    let stopIdleWatch: (() => void) | null = null
    const authStore = useAuthStore()
    const cartStore = useCartStore()
    const kioskStore = useKioskStore()
    const orderStore = useOrderStore()

    function syncSessionTimer() {
      if (!authStore.isAuthenticated || !authStore.sessionExpiry) {
        kioskStore.setSessionRemaining(0)
        return
      }

      const remaining = Math.max(
        0,
        Math.ceil((authStore.sessionExpiry.getTime() - Date.now()) / 1000),
      )

      kioskStore.setSessionRemaining(remaining)

      if (remaining <= 0) {
        authStore.logout()
        navigateTo('/')
      }
    }

    function startSessionTimer() {
      if (sessionTimer !== null) {
        return
      }

      syncSessionTimer()
      sessionTimer = setInterval(syncSessionTimer, 1000)
    }

    async function enterKioskFullscreen() {
      try {
        if (document.fullscreenEnabled && !document.fullscreenElement) {
          await document.documentElement.requestFullscreen()
          kioskStore.isFullscreen = true
        }
      } catch {
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        const authStore = useAuthStore()
        if (authStore.isAuthenticated && authStore.sessionExpiry) {
          const now = Date.now()
          const expiry = new Date(authStore.sessionExpiry).getTime()
          if (now >= expiry) {
            authStore.logout()
            navigateTo('/')
            return
          }
        }
        kioskStore.heartbeat()
        syncSessionTimer()
      }
    }

    function handleActivity() {
      kioskStore.heartbeat()
      syncSessionTimer()
    }

    async function handleIdleState(isIdle: boolean) {
      if (!isIdle) return

      authStore.logout()
      cartStore.clearCart()
      orderStore.clearCurrentOrder()
      kioskStore.clearIdleTimer()
      await navigateTo('/')
    }

    function handleFullscreenChange() {
      kioskStore.isFullscreen = !!document.fullscreenElement
    }

    function cleanup() {
      if (sessionTimer !== null) {
        clearInterval(sessionTimer)
      }
      document.removeEventListener('touchstart', handleActivity)
      document.removeEventListener('mousedown', handleActivity)
      document.removeEventListener('keydown', handleActivity)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
      window.removeEventListener('beforeunload', cleanup)
      if (stopIdleWatch) {
        stopIdleWatch()
        stopIdleWatch = null
      }
    }

    if (import.meta.client) {
      enterKioskFullscreen()
      startSessionTimer()
      stopIdleWatch = watch(() => kioskStore.isIdle, handleIdleState)

      document.addEventListener('touchstart', handleActivity, { passive: true })
      document.addEventListener('mousedown', handleActivity)
      document.addEventListener('keydown', handleActivity)
      document.addEventListener('visibilitychange', handleVisibilityChange)
      window.addEventListener('beforeunload', cleanup)
      document.addEventListener('fullscreenchange', handleFullscreenChange)
    }
  }
})
