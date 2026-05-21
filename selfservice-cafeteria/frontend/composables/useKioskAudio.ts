import { ref, onMounted } from 'vue'
import * as Tone from 'tone'

const isEnabled = ref(true)
const isInitialized = ref(false)

const STORAGE_KEY = 'kiosk-audio-enabled'

if (typeof localStorage !== 'undefined') {
  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored !== null) {
    isEnabled.value = stored === 'true'
  }
}

async function initAudio() {
  if (isInitialized.value) return
  try {
    await Tone.start()
    isInitialized.value = true
  } catch (err) {
    console.warn('[KioskAudio] Failed to initialize Tone.js:', err)
  }
}

function ensureAudio() {
  if (!isEnabled.value) return false
  if (!isInitialized.value) {
    initAudio()
    return false
  }
  return true
}

export function useKioskAudio() {
  onMounted(() => {
    const handler = () => {
      if (!isInitialized.value) {
        initAudio()
      }
    }
    window.addEventListener('click', handler, { once: true })
    window.addEventListener('touchstart', handler, { once: true })
  })

  function toggleAudio() {
    isEnabled.value = !isEnabled.value
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, String(isEnabled.value))
    }
    if (isEnabled.value && !isInitialized.value) {
      initAudio()
    }
  }

  function playBeep() {
    if (!ensureAudio()) return
    const synth = new Tone.Synth({ volume: -20 }).toDestination()
    synth.triggerAttackRelease('C5', '32n')
    setTimeout(() => synth.dispose(), 500)
  }

  function playSuccess() {
    if (!ensureAudio()) return
    const synth = new Tone.PolySynth(Tone.Synth, { volume: -12 }).toDestination()
    synth.triggerAttackRelease(['C4', 'E4', 'G4'], '8n')
    setTimeout(() => synth.dispose(), 1000)
  }

  function playError() {
    if (!ensureAudio()) return
    const synth = new Tone.Synth({
      oscillator: { type: 'sawtooth' },
      volume: -8
    }).toDestination()
    synth.triggerAttackRelease('A2', '4n')
    setTimeout(() => synth.dispose(), 1000)
  }

  function playAddToCart() {
    if (!ensureAudio()) return
    const synth = new Tone.MembraneSynth({ volume: -15 }).toDestination()
    synth.triggerAttackRelease('C3', '16n')
    setTimeout(() => synth.dispose(), 500)
  }

  function playOrderComplete() {
    if (!ensureAudio()) return
    const synth = new Tone.Synth({ volume: -10 }).toDestination()
    const now = Tone.now()
    synth.triggerAttackRelease('C4', '8n', now)
    synth.triggerAttackRelease('E4', '8n', now + 0.15)
    synth.triggerAttackRelease('G4', '8n', now + 0.3)
    synth.triggerAttackRelease('C5', '4n', now + 0.45)
    setTimeout(() => synth.dispose(), 1500)
  }

  function playSessionWarning() {
    if (!ensureAudio()) return
    const synth = new Tone.Synth({
      oscillator: { type: 'sine' },
      volume: -15
    }).toDestination()
    synth.triggerAttackRelease('G5', '16n')
    setTimeout(() => synth.dispose(), 500)
  }

  return {
    isEnabled,
    isInitialized,
    toggleAudio,
    playBeep,
    playSuccess,
    playError,
    playAddToCart,
    playOrderComplete,
    playSessionWarning
  }
}
