import { useEventListener } from '@vueuse/core'

const publicPages = ['/', '/language', '/face-scan', '/pin']

export function useIdleTimer() {
  const authStore = useAuthStore()
  const kioskStore = useKioskStore()
  const uiStore = useUiStore()
  const route = useRoute()
  const router = useRouter()

  let checkInterval: ReturnType<typeof setInterval> | null = null
  let warned = false

  function isPublicPage(): boolean {
    return publicPages.includes(route.path)
  }

  function resetTimer() {
    if (authStore.isAuthenticated) {
      kioskStore.resetIdleTimer()
      warned = false
    }
  }

  function performLogout() {
    uiStore.showToast('inactiveLogout', 'info')
    authStore.logout()
    warned = false
    navigateTo('/')
  }

  function checkIdle() {
    if (!authStore.isAuthenticated || isPublicPage()) return

    const remaining = idleTimeout - (Date.now() - kioskStore.lastActivity)

    if (remaining <= 30000 && remaining > 0 && !warned) {
      uiStore.showToast('sessionExpiring', 'info')
      warned = true
    }

    if (remaining <= 0) {
      performLogout()
    }
  }

  onMounted(() => {
    if (authStore.isAuthenticated) {
      kioskStore.resetIdleTimer()
    }

    useEventListener(window, 'click', resetTimer)
    useEventListener(window, 'touchstart', resetTimer)
    useEventListener(window, 'keydown', resetTimer)

    checkInterval = setInterval(checkIdle, 5000)
  })

  onUnmounted(() => {
    if (checkInterval) {
      clearInterval(checkInterval)
      checkInterval = null
    }
  })
}
