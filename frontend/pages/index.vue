<template>
  <IdleScreen
    @select-language="handleLanguageSelect"
    @start="handleStart"
    @manual-start="handleManualStart"
    @help="helpVisible = true"
  />

  <ClientOnly>
    <HelpModal
      :visible="helpVisible"
      @close="helpVisible = false"
      @return-home="helpVisible = false"
    />
  </ClientOnly>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useKioskStore } from '~/stores/kiosk.store'
import { useUiStore } from '~/stores/ui.store'
import { useCookie, useNuxtApp, useRouter } from '#imports'

const router = useRouter()
const { $i18n } = useNuxtApp()
const uiStore = useUiStore()
const kioskStore = useKioskStore()
const languageCookie = useCookie<string>('kiosk-lang')
const helpVisible = ref(false)
const i18n = $i18n as {
  locale: { value: string }
  setLocale?: (locale: string) => Promise<void> | void
}

async function handleLanguageSelect(code: string) {
  if (i18n.setLocale) {
    await i18n.setLocale(code)
  } else {
    i18n.locale.value = code
  }

  uiStore.setLanguage(code)
  languageCookie.value = code
}

function handleStart() {
  kioskStore.heartbeat()
  router.push('/auth')
}

function handleManualStart() {
  kioskStore.heartbeat()
  router.push('/auth?mode=manual')
}
</script>
