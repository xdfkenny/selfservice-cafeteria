import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'

const isEnabled = ref(false)
let synth: SpeechSynthesis | null = null
let currentUtterance: SpeechSynthesisUtterance | null = null

export function useVoiceAssistance() {
  const { locale } = useI18n()

  onMounted(() => {
    if (typeof window !== 'undefined') {
      synth = window.speechSynthesis
    }
  })

  const isSupported = computed(() => {
    return typeof window !== 'undefined' && 'speechSynthesis' in window
  })

  function getVoiceLang(): string {
    const langMap: Record<string, string> = {
      en: 'en-US',
      es: 'es-ES',
      zh: 'zh-CN',
      fr: 'fr-FR'
    }
    return langMap[locale.value] || 'en-US'
  }

  function speak(text: string, lang?: string) {
    if (!isSupported.value || !isEnabled.value || !synth) return

    stop()

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = lang || getVoiceLang()
    utterance.rate = 1
    utterance.pitch = 1
    utterance.volume = 1

    currentUtterance = utterance
    synth.speak(utterance)
  }

  function pause() {
    if (synth && synth.speaking) {
      synth.pause()
    }
  }

  function resume() {
    if (synth && synth.paused) {
      synth.resume()
    }
  }

  function stop() {
    if (synth) {
      synth.cancel()
    }
    currentUtterance = null
  }

  return {
    isEnabled,
    isSupported,
    speak,
    pause,
    resume,
    stop
  }
}
