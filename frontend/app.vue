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
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Toaster } from 'vue-sonner'
import { useKioskStore } from './stores/kiosk.store'
import { useUiStore } from './stores/ui.store'
import { useHead, useI18n } from '#imports'

type ViewportMode = 'desktop' | 'tablet-landscape' | 'tablet-portrait' | 'phone'

type ViewportState = {
  mode: ViewportMode
  isPortrait: boolean
  isTouch: boolean
  isCompact: boolean
}

const initialViewport = import.meta.client
  ? getViewportState()
  : {
      mode: 'desktop' as ViewportMode,
      isPortrait: false,
      isTouch: false,
      isCompact: false,
    }

const kioskStore = useKioskStore()
const uiStore = useUiStore()
const { locale } = useI18n()
const viewportMode = ref<ViewportMode>(initialViewport.mode)
const isPortraitViewport = ref(initialViewport.isPortrait)
const isTouchViewport = ref(initialViewport.isTouch)
const isCompactViewport = ref(initialViewport.isCompact)

const viewportClass = computed(() => {
  if (!import.meta.client) return ''

  return [
    `viewport-${viewportMode.value}`,
    isPortraitViewport.value ? 'orientation-portrait' : 'orientation-landscape',
    isTouchViewport.value ? 'input-touch' : 'input-precision',
    isCompactViewport.value ? 'viewport-compact' : '',
    viewportMode.value === 'phone' || viewportMode.value === 'tablet-portrait'
      ? 'layout-stack'
      : 'layout-wide',
  ].join(' ')
})

const htmlClass = computed(() => {
  return [
    uiStore.colorMode === 'dark' ? 'dark' : '',
    uiStore.isHighContrast ? 'high-contrast' : '',
    uiStore.isLargeText ? 'large-text' : '',
    viewportClass.value,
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
  syncViewport()
  window.addEventListener('resize', syncViewport, { passive: true })
  window.addEventListener('orientationchange', syncViewport)
  kioskStore.startIdleTimer()
})

onBeforeUnmount(() => {
  if (!import.meta.client) return
  window.removeEventListener('resize', syncViewport)
  window.removeEventListener('orientationchange', syncViewport)
})

function syncViewport() {
  if (!import.meta.client) return

  const nextState = getViewportState()
  viewportMode.value = nextState.mode
  isPortraitViewport.value = nextState.isPortrait
  isTouchViewport.value = nextState.isTouch
  isCompactViewport.value = nextState.isCompact
}

function getViewportState(): ViewportState {
  const width = window.innerWidth
  const height = window.innerHeight
  const shortSide = Math.min(width, height)
  const isPortrait =
    height >= width
  const isTouch =
    window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0
  const isCompact = width <= 420

  if (width <= 760 || shortSide <= 480) {
    return { mode: 'phone', isPortrait, isTouch, isCompact }
  }

  if (isPortrait && width <= 1180) {
    return { mode: 'tablet-portrait', isPortrait, isTouch, isCompact }
  }

  if (width <= 1180 || shortSide <= 900) {
    return { mode: 'tablet-landscape', isPortrait, isTouch, isCompact }
  }

  return { mode: 'desktop', isPortrait, isTouch, isCompact }
}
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
