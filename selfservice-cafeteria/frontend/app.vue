<template>
  <div id="app" :class="{ dark: isDark, 'high-contrast': uiStore.highContrast, 'large-text': uiStore.largeText, 'text-xl': uiStore.largeText }">
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
    <AppToast />
  </div>
</template>

<script setup lang="ts">
import { useColorMode } from '@vueuse/core'

const uiStore = useUiStore()
const colorMode = useColorMode()

const isDark = computed(() => colorMode.value === 'dark')

watch(() => uiStore.theme, (val) => {
  if (colorMode.value !== val) {
    colorMode.value = val
  }
}, { immediate: true })

watch(() => colorMode.value, (val) => {
  const newTheme = val === 'dark' ? 'dark' : 'light'
  if (uiStore.theme !== newTheme) {
    uiStore.theme = newTheme
  }
})

onMounted(() => {
  watch(() => uiStore.largeText, (val) => {
    document.documentElement.classList.toggle('large-text', val)
  }, { immediate: true })

  watch(() => uiStore.highContrast, (val) => {
    document.documentElement.classList.toggle('high-contrast', val)
  }, { immediate: true })
})
</script>

<style>
#app {
  min-height: 100vh;
}
</style>
