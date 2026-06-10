<template>
  <KioskErrorBoundary
    :reset-key="routeBoundaryKey"
    :eyebrow="t('recovery.route.eyebrow')"
    :title="t('recovery.route.title')"
    :description="t('recovery.route.description')"
    :retry-label="t('recovery.actions.retryScreen')"
    :secondary-label="t('common.home')"
    secondary-icon="home"
    :staff-label="t('help.callStaff')"
    @reset="resetRouteBoundary"
    @secondary="returnHomeFromRouteError"
    @staff-help="handleRouteBoundaryHelp"
    @captured="handleRouteBoundaryCaptured"
  >
    <NuxtLayout>
      <NuxtPage :key="route.fullPath" />
    </NuxtLayout>
  </KioskErrorBoundary>
  <ClientOnly>
    <SessionBanner />
  </ClientOnly>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useHelpActions } from '~/composables/useHelpActions'
import { useKioskStore } from './stores/kiosk.store'
import { useUiStore } from './stores/ui.store'
import { useHead, useI18n, useRoute, useRouter } from '#imports'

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
const { locale, t } = useI18n()
const route = useRoute()
const router = useRouter()
const { notifyStaff } = useHelpActions()
const viewportMode = ref<ViewportMode>(initialViewport.mode)
const isPortraitViewport = ref(initialViewport.isPortrait)
const isTouchViewport = ref(initialViewport.isTouch)
const isCompactViewport = ref(initialViewport.isCompact)
const routeBoundaryKey = ref(0)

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

function resetRouteBoundary() {
  routeBoundaryKey.value += 1
}

function returnHomeFromRouteError() {
  routeBoundaryKey.value += 1
  void router.push('/')
}

function handleRouteBoundaryHelp() {
  notifyStaff()
}

function handleRouteBoundaryCaptured(payload: { error: unknown; info: string }) {
  if (import.meta.dev) {
    console.error('[RouteBoundary]', route.fullPath, payload.info, payload.error)
  }
}
</script>

<style>
/* Page transitions — spring-based, GPU-composited (Emil Kowalski principles) */
.page-enter-active {
  transition:
    opacity 0.35s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.4s cubic-bezier(0.22, 1, 0.36, 1);
}
.page-leave-active {
  transition:
    opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1),
    transform 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}
.page-enter-from {
  opacity: 0;
  transform: translateY(12px) scale(0.99);
}
.page-leave-to {
  opacity: 0;
  transform: translateY(-8px) scale(0.99);
}
</style>
