<template>
  <div class="auth-layout" @click="kioskStore.heartbeat()">
    <div class="auth-container">
      <slot />
    </div>
    <button class="help-floating no-print" @click="helpVisible=true" aria-label="Need Help?">
      <el-icon size="32"><QuestionFilled /></el-icon>
      <span>{{ t('help.title') }}</span>
    </button>
    <ClientOnly>
      <HelpModal
        :visible="helpVisible"
        @close="helpVisible = false"
        @return-home="returnHomeFromHelp"
      />
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useKioskStore } from '~/stores/kiosk.store'
import { useI18n, useRouter } from '#imports'

const router = useRouter()
const kioskStore = useKioskStore()
const { t } = useI18n()
const helpVisible = ref(false)

function returnHomeFromHelp() {
  helpVisible.value = false
  router.push('/')
}
</script>

<style scoped>
.auth-layout {
  min-height: 100vh;
  min-height: 100dvh;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  padding:
    calc(var(--kiosk-safe-top) + 16px)
    calc(var(--kiosk-safe-right) + 16px)
    calc(var(--kiosk-safe-bottom) + 16px)
    calc(var(--kiosk-safe-left) + 16px);
  background:
    linear-gradient(180deg, rgba(247, 249, 252, 0.96) 0%, rgba(238, 243, 248, 1) 100%);
  position: relative;
}
.auth-container {
  width: 100%;
  max-width: 820px;
  padding: 8px;
}
.help-floating {
  position: fixed;
  bottom: calc(var(--kiosk-safe-bottom) + 24px);
  right: calc(var(--kiosk-safe-right) + 24px);
  z-index: 1102;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 24px;
  background: var(--kiosk-surface-strong);
  color: var(--kiosk-primary-strong);
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: 999px;
  font-size: 18px;
  font-weight: 800;
  cursor: pointer;
  box-shadow: var(--kiosk-shadow);
}
.help-floating:active { transform: scale(0.96); }

:global(html.layout-stack) .auth-layout {
  align-items: stretch;
  justify-content: flex-start;
}

:global(html.layout-stack) .auth-container {
  max-width: 100%;
  padding: 0;
}

:global(html.layout-stack) .help-floating {
  top: calc(var(--kiosk-safe-top) + 16px);
  right: calc(var(--kiosk-safe-right) + 16px);
  bottom: auto;
  min-height: 52px;
  padding: 12px 16px;
  border-radius: 16px;
  font-size: 16px;
}

:global(html.viewport-compact) .help-floating span {
  display: none;
}
</style>
