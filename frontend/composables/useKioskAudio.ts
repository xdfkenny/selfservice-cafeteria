import { useUiStore } from '~/stores/ui.store'

let audioContext: AudioContext | null = null

function getAudioContext(): AudioContext {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
  }
  if (audioContext.state === 'suspended') {
    audioContext.resume()
  }
  return audioContext
}

function ensureInit() {
  getAudioContext()
}

export function useKioskAudio() {
  const uiStore = useUiStore()

  async function playBeep() {
    if (!uiStore.isAudioEnabled) return
    ensureInit()
    const Tone = await import('tone')
    const synth = new Tone.Synth().toDestination()
    synth.triggerAttackRelease('C5', '8n')
  }

  async function playSuccess() {
    if (!uiStore.isAudioEnabled) return
    ensureInit()
    const Tone = await import('tone')
    const synth = new Tone.PolySynth(Tone.Synth).toDestination()
    const now = Tone.now()
    synth.triggerAttackRelease('C5', '8n', now)
    synth.triggerAttackRelease('E5', '8n', now + 0.1)
    synth.triggerAttackRelease('G5', '8n', now + 0.2)
  }

  async function playError() {
    if (!uiStore.isAudioEnabled) return
    ensureInit()
    const Tone = await import('tone')
    const synth = new Tone.Synth().toDestination()
    synth.triggerAttackRelease('A2', '4n')
  }

  async function playAddToCart() {
    if (!uiStore.isAudioEnabled) return
    ensureInit()
    const Tone = await import('tone')
    const synth = new Tone.MembraneSynth().toDestination()
    synth.triggerAttackRelease('C3', '8n')
  }

  function initOnInteraction() {
    document.addEventListener('click', () => { getAudioContext() }, { once: true })
    document.addEventListener('touchstart', () => { getAudioContext() }, { once: true })
  }

  return {
    playBeep,
    playSuccess,
    playError,
    playAddToCart,
    initOnInteraction,
  }
}
