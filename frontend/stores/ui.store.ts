import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { DEFAULT_LANGUAGE } from 'shared/constants/index'

export type TextDirection = 'ltr' | 'rtl'

export const RTL_LANGUAGES = ['ar', 'he', 'fa', 'ur']

export const useUiStore = defineStore('ui', () => {
  const colorMode = ref<'light' | 'dark'>('light')
  const isHighContrast = ref<boolean>(false)
  const isLargeText = ref<boolean>(false)
  const isAudioEnabled = ref<boolean>(false)
  const isReducedMotion = ref<boolean>(false)
  const activeLanguage = ref<string>(DEFAULT_LANGUAGE)
  const textDirection = ref<TextDirection>('ltr')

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

  function toggleReducedMotion() {
    isReducedMotion.value = !isReducedMotion.value
  }

  function setLanguage(code: string) {
    activeLanguage.value = code
    // Auto-detect RTL
    const langCode = code.split('-')[0]
    textDirection.value = RTL_LANGUAGES.includes(langCode) ? 'rtl' : 'ltr'
    
    // Update HTML dir attribute
    if (import.meta.client) {
      document.documentElement.dir = textDirection.value
      document.documentElement.lang = code
    }
  }

  function setTextDirection(direction: TextDirection) {
    textDirection.value = direction
    if (import.meta.client) {
      document.documentElement.dir = direction
    }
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

  const isRTL = computed(() => textDirection.value === 'rtl')

  return {
    colorMode,
    isHighContrast,
    isLargeText,
    isAudioEnabled,
    isReducedMotion,
    activeLanguage,
    textDirection,
    toggleTheme,
    toggleHighContrast,
    toggleLargeText,
    toggleAudio,
    toggleReducedMotion,
    setLanguage,
    setTextDirection,
    currentTheme,
    accessibilityMode,
    isRTL,
  }
})
