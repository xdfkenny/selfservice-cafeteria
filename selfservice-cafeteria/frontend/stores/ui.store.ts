import { defineStore } from 'pinia'
import { useColorMode } from '@vueuse/core'

export const useUiStore = defineStore('ui', () => {
  const colorMode = useColorMode()

  const language = ref('en')
  const theme = ref(colorMode.value === 'dark' ? 'dark' : 'light')
  const highContrast = ref(false)
  const largeText = ref(false)
  const isLoading = ref(false)
  const toast = ref<{ message: string; type: 'success' | 'error' | 'info' } | null>(null)

  function setLanguage(lang: string) {
    language.value = lang
  }

  function toggleTheme() {
    theme.value = theme.value === 'light' ? 'dark' : 'light'
    colorMode.value = theme.value
  }

  function toggleHighContrast() {
    highContrast.value = !highContrast.value
  }

  function toggleLargeText() {
    largeText.value = !largeText.value
  }

  function showToast(message: string, type: 'success' | 'error' | 'info' = 'info') {
    toast.value = { message, type }
    setTimeout(() => {
      toast.value = null
    }, 3000)
  }

  return {
    language,
    theme,
    highContrast,
    largeText,
    isLoading,
    toast,
    setLanguage,
    toggleTheme,
    toggleHighContrast,
    toggleLargeText,
    showToast
  }
})
