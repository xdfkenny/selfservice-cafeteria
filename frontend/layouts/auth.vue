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
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1a365d 0%, #2a4a7f 50%, #1a365d 100%);
  position: relative;
}
.auth-container {
  width: 100%;
  max-width: 600px;
  padding: 24px;
}
.help-floating {
  position: fixed;
  bottom: 24px;
  right: 24px;
  z-index: 1102;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 24px;
  background: white;
  color: #1a365d;
  border: none;
  border-radius: 40px;
  font-size: 18px;
  cursor: pointer;
  box-shadow: 0 4px 16px rgba(0,0,0,0.2);
}
.help-floating:active { transform: scale(0.96); }
</style>
