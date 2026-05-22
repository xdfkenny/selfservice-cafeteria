import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { DEFAULT_LANGUAGE } from 'shared/constants/index'

export const useUiStore = defineStore('ui', () => {
  const colorMode = ref<'light' | 'dark'>('light')
  const isHighContrast = ref<boolean>(false)
  const isLargeText = ref<boolean>(false)
  const isAudioEnabled = ref<boolean>(false)
  const activeLanguage = ref<string>(DEFAULT_LANGUAGE)

  function toggleTheme() {
    colorMode.value = colorMode.value === 'light' ? 'dark' : 'light'
  }

  function toggleHighContrast() {
    isHighContrast.value = !isHighContrast.value
  }

  function toggleLargeText() {
    isLargeText.value = !isLargeText.value
  }

  function toggleAudio() {
    isAudioEnabled.value = !isAudioEnabled.value
  }

  function setLanguage(code: string) {
    activeLanguage.value = code
  }

  const currentTheme = computed(() => {
    return colorMode.value
  })

  const accessibilityMode = computed<'none' | 'high-contrast' | 'large-text' | 'both'>(() => {
    if (isHighContrast.value && isLargeText.value) return 'both'
    if (isHighContrast.value) return 'high-contrast'
    if (isLargeText.value) return 'large-text'
    return 'none'
  })

  return {
    colorMode,
    isHighContrast,
    isLargeText,
    isAudioEnabled,
    activeLanguage,
    toggleTheme,
    toggleHighContrast,
    toggleLargeText,
    toggleAudio,
    setLanguage,
    currentTheme,
    accessibilityMode,
  }
})
