import { ref, onMounted, onUnmounted } from 'vue'

import { useUiStore } from '~/stores/ui.store'

export function useVoiceAssistance() {
  const uiStore = useUiStore()
  const isSupported = ref(false)

  let utterance: SpeechSynthesisUtterance | null = null

  function checkSupport() {
    isSupported.value = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
  }

  onMounted(() => {
    checkSupport()
  })

  function speak(text: string, lang: string = 'en') {
    if (!isSupported.value || !uiStore.isAudioEnabled) return

    window.speechSynthesis.cancel()

    utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = lang
    utterance.rate = 1.0
    utterance.pitch = 1.0
    utterance.volume = 1.0

    window.speechSynthesis.speak(utterance)
  }

  function stopSpeaking() {
    window.speechSynthesis.cancel()
    utterance = null
  }

  onUnmounted(() => {
    stopSpeaking()
  })

  return {
    isSupported,
    speak,
    stopSpeaking,
  }
}
