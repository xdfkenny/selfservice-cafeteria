import { computed, onUnmounted } from 'vue'

import { useKioskStore } from '~/stores/kiosk.store'

export function useKioskMode() {
  const kioskStore = useKioskStore()
  const isFullscreen = computed(() => kioskStore.isFullscreen)

  let autoEnterTimer: ReturnType<typeof setTimeout> | null = null

  async function enterKiosk() {
    try {
      const screenfull = await import('screenfull')
      if (screenfull.default.isEnabled) {
        await screenfull.default.request()
        kioskStore.isFullscreen = true
      }
    } catch {
    }
  }

  async function exitKiosk() {
    try {
      const screenfull = await import('screenfull')
      if (screenfull.default.isEnabled && screenfull.default.isFullscreen) {
        await screenfull.default.exit()
        kioskStore.isFullscreen = false
      }
    } catch {
    }
  }

  function scheduleAutoEnter() {
    clearAutoEnter()
    autoEnterTimer = setTimeout(() => {
      enterKiosk()
    }, 3000)
  }

  function clearAutoEnter() {
    if (autoEnterTimer !== null) {
      clearTimeout(autoEnterTimer)
      autoEnterTimer = null
    }
  }

  function toggleFullscreen() {
    if (kioskStore.isFullscreen) {
      exitKiosk()
    } else {
      enterKiosk()
    }
  }

  onUnmounted(() => {
    clearAutoEnter()
  })

  return {
    isFullscreen,
    enterKiosk,
    exitKiosk,
    toggleFullscreen,
    scheduleAutoEnter,
    clearAutoEnter,
  }
}
