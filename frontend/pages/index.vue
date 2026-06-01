<template>
  <div>
    <IdleScreen
      @select-language="handleLanguageSelect"
      @start="handleStart"
      @help="helpVisible = true"
    />

    <ClientOnly>
      <HelpModal
        :visible="helpVisible"
        @close="helpVisible = false"
        @call-staff="handleHelpCall"
        @return-home="helpVisible = false"
      />
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useHelpActions } from '~/composables/useHelpActions'
import { useKioskStore } from '~/stores/kiosk.store'
import { useUiStore } from '~/stores/ui.store'
import { useCookie, useNuxtApp, useRouter } from '#imports'

const router = useRouter()
const { $i18n } = useNuxtApp()
const uiStore = useUiStore()
const kioskStore = useKioskStore()
const { notifyStaff } = useHelpActions()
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

  kioskStore.heartbeat()
  router.push('/menu')
}

function handleStart() {
  kioskStore.heartbeat()
  router.push('/menu')
}

function handleHelpCall() {
  helpVisible.value = false
  notifyStaff()
}
</script>
