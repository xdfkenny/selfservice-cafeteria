<script setup lang="ts">
import { computed } from 'vue'
import { useAuthStore } from '~/stores/auth.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useI18n } from '#imports'

const authStore = useAuthStore()
const kioskStore = useKioskStore()
const { t } = useI18n()

const visible = computed(() => {
  return authStore.isAuthenticated && kioskStore.sessionRemaining > 0 && kioskStore.sessionRemaining <= 60
})

function extendSession() {
  authStore.extendSession()
  kioskStore.heartbeat()
}
</script>

<template>
  <Transition name="session-banner">
    <div v-if="visible" class="session-banner kiosk-surface kiosk-surface--strong">
      <div class="session-banner__copy">
        <strong>{{ t('session.expiring') }}</strong>
        <span>{{ t('session.secondsRemaining', { seconds: kioskStore.sessionRemaining }) }}</span>
      </div>
      <CountdownTimer :seconds="kioskStore.sessionRemaining" :total-seconds="60" :warning-threshold="30" :critical-threshold="10" />
      <KioskButton variant="primary" size="large" icon="refresh" @click="extendSession">
        {{ t('common.continue') }}
      </KioskButton>
    </div>
  </Transition>
</template>

<style scoped>
.session-banner {
  position: fixed;
  top: calc(var(--kiosk-safe-top) + 16px);
  right: calc(var(--kiosk-safe-right) + 16px);
  z-index: 60;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 18px;
  border-radius: 24px;
}

.session-banner__copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.session-banner__copy strong {
  font-size: 0.96rem;
}

.session-banner__copy span {
  color: var(--kiosk-text-muted);
  font-size: 0.84rem;
  font-weight: 700;
}

.session-banner-enter-active,
.session-banner-leave-active {
  transition: opacity var(--duration-fast) var(--ease-spring), transform var(--duration-fast) var(--ease-spring);
}

.session-banner-enter-from,
.session-banner-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

</style>

<style>
html.layout-stack .session-banner,
html.viewport-phone .session-banner,
html.viewport-compact .session-banner {
  left: calc(var(--kiosk-safe-left) + 12px);
  right: calc(var(--kiosk-safe-right) + 12px);
  top: calc(var(--kiosk-safe-top) + 12px);
  flex-direction: column;
  align-items: stretch;
}
</style>
