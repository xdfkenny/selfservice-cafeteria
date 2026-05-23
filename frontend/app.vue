<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <ClientOnly>
    <Toaster
      rich-colors
      position="top-center"
      :toast-options="toastOptions"
    />
  </ClientOnly>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { Toaster } from 'vue-sonner'
import { useKioskStore } from './stores/kiosk.store'
import { useUiStore } from './stores/ui.store'
import { useHead, useI18n } from '#imports'

const kioskStore = useKioskStore()
const uiStore = useUiStore()
const { locale } = useI18n()

const htmlClass = computed(() => {
  return [
    uiStore.colorMode === 'dark' ? 'dark' : '',
    uiStore.isHighContrast ? 'high-contrast' : '',
    uiStore.isLargeText ? 'large-text' : '',
  ].filter(Boolean).join(' ')
})

const toastOptions = {
  style: {
    fontSize: '1.1rem',
    padding: '18px 22px',
    borderRadius: '8px',
  },
}

useHead({
  htmlAttrs: {
    lang: computed(() => locale.value || uiStore.activeLanguage || 'en'),
    class: htmlClass,
  },
})

onMounted(() => {
  kioskStore.startIdleTimer()
})
</script>

<style>
.page-enter-active,
.page-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}
.page-enter-from {
  opacity: 0;
  transform: translateY(20px);
}
.page-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}
</style>
