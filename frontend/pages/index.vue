<template>
  <IdleScreen
    @select-language="handleLanguageSelect"
    @start="handleStart"
  />
</template>

<script setup lang="ts">
import { useUiStore } from '~/stores/ui.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useI18n, useRouter } from '#imports'

const router = useRouter()
const uiStore = useUiStore()
const kioskStore = useKioskStore()
const { locale } = useI18n()

function handleLanguageSelect(code: string) {
  uiStore.setLanguage(code)
  locale.value = code
}

function handleStart() {
  kioskStore.heartbeat()
  router.push('/auth')
}
</script>
