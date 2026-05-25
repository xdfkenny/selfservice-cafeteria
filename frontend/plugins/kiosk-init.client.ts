import { defineNuxtPlugin, navigateTo, useAuthStore, useKioskStore } from '#imports'

export default defineNuxtPlugin({
  name: 'kiosk-init',
  enforce: 'post',
  setup() {
    let idleTimer: ReturnType<typeof setTimeout> | null = null
    let sessionTimer: ReturnType<typeof setInterval> | null = null

    function resetIdleTimer() {
      if (idleTimer !== null) {
        clearTimeout(idleTimer)
      }
      idleTimer = setTimeout(() => {
        const kioskStore = useKioskStore()
        kioskStore.heartbeat()
      }, 30000)
    }

    function syncSessionTimer() {
      const authStore = useAuthStore()
      const kioskStore = useKioskStore()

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
        navigateTo('/auth')
      }
    }

    function startSessionTimer() {
      if (sessionTimer !== null) {
        return
      }

      syncSessionTimer()
      sessionTimer = setInterval(syncSessionTimer, 1000)
    }

    function preventBackNavigation() {
      history.pushState(null, '', location.href)
      window.addEventListener('popstate', () => {
        history.pushState(null, '', location.href)
      })
    }

    async function enterKioskFullscreen() {
      try {
        if (document.fullscreenEnabled && !document.fullscreenElement) {
          await document.documentElement.requestFullscreen()
          const kioskStore = useKioskStore()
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
            navigateTo('/auth')
            return
          }
        }
        resetIdleTimer()
        syncSessionTimer()
      }
    }

    function handleTouch() {
      resetIdleTimer()
      syncSessionTimer()
    }

    function cleanup() {
      if (idleTimer !== null) {
        clearTimeout(idleTimer)
      }
      if (sessionTimer !== null) {
        clearInterval(sessionTimer)
      }
      document.removeEventListener('touchstart', handleTouch)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }

    if (import.meta.client) {
      preventBackNavigation()
      enterKioskFullscreen()
      resetIdleTimer()
      startSessionTimer()

      document.addEventListener('touchstart', handleTouch, { passive: true })
      document.addEventListener('visibilitychange', handleVisibilityChange)
      window.addEventListener('beforeunload', cleanup)

      document.addEventListener('fullscreenchange', () => {
        const kioskStore = useKioskStore()
        kioskStore.isFullscreen = !!document.fullscreenElement
      })
    }
  }
})
