import { ref, onMounted, onUnmounted } from 'vue'
import screenfull from 'screenfull'

const isFullscreen = ref(false)
const staffPin = '1234'

export function useKioskMode() {
  let autoEnterTimer: ReturnType<typeof setTimeout> | null = null

  function updateFullscreenState() {
    isFullscreen.value = screenfull.isEnabled && screenfull.isFullscreen
  }

  onMounted(() => {
    if (screenfull.isEnabled) {
      screenfull.on('change', updateFullscreenState)
      updateFullscreenState()
    }
  })

  onUnmounted(() => {
    if (screenfull.isEnabled) {
      screenfull.off('change', updateFullscreenState)
    }
    if (autoEnterTimer) {
      clearTimeout(autoEnterTimer)
    }
  })

  async function enterKiosk() {
    if (!screenfull.isEnabled) return
    try {
      await screenfull.request()
      isFullscreen.value = true

      if (typeof document !== 'undefined') {
        document.body.classList.add('kiosk-mode')
      }
    } catch (err) {
      console.warn('[KioskMode] Failed to enter fullscreen:', err)
    }
  }

  async function exitKiosk() {
    if (!screenfull.isEnabled) return

    const enteredPin = typeof window !== 'undefined'
      ? window.prompt('Enter staff PIN to exit kiosk mode:') || ''
      : ''

    if (enteredPin !== staffPin) {
      console.warn('[KioskMode] Incorrect PIN')
      return
    }

    try {
      await screenfull.exit()
      isFullscreen.value = false

      if (typeof document !== 'undefined') {
        document.body.classList.remove('kiosk-mode')
      }
    } catch (err) {
      console.warn('[KioskMode] Failed to exit fullscreen:', err)
    }
  }

  function scheduleAutoEnter(delayMs = 3000) {
    if (autoEnterTimer) {
      clearTimeout(autoEnterTimer)
    }
    autoEnterTimer = setTimeout(() => {
      if (!isFullscreen.value) {
        enterKiosk()
      }
    }, delayMs)
  }

  function cancelAutoEnter() {
    if (autoEnterTimer) {
      clearTimeout(autoEnterTimer)
      autoEnterTimer = null
    }
  }

  return {
    isFullscreen,
    enterKiosk,
    exitKiosk,
    scheduleAutoEnter,
    cancelAutoEnter
  }
}
