<template>
  <div class="auth-layout" @click="kioskStore.heartbeat()">
    <div class="auth-layout__backdrop" />

    <header class="auth-layout__utility no-print">
      <NuxtLink to="/" class="auth-layout__brand">
        <img src="/logo-school.svg" alt="School Logo" class="auth-layout__brand-logo" >
        <div>
          <span class="auth-layout__brand-eyebrow">{{ t('receipt.cafeteria') }}</span>
          <strong class="auth-layout__brand-title">{{ t('receipt.school') }}</strong>
        </div>
      </NuxtLink>

      <button class="auth-layout__help" :aria-label="t('help.title')" @click="helpVisible = true">
        <KioskIcon name="support_agent" size="sm" tone="lime" :filled="true" />
        <span>{{ t('help.title') }}</span>
      </button>
    </header>

    <main class="auth-layout__container">
      <slot />
    </main>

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
  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  padding:
    calc(var(--kiosk-safe-top) + 18px)
    calc(var(--kiosk-safe-right) + 18px)
    calc(var(--kiosk-safe-bottom) + 18px)
    calc(var(--kiosk-safe-left) + 18px);
  overflow: hidden;
}

.auth-layout__backdrop {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 14% 16%, rgba(20, 110, 104, 0.14), transparent 24%),
    radial-gradient(circle at 86% 18%, rgba(229, 157, 79, 0.14), transparent 24%),
    linear-gradient(180deg, rgba(247, 241, 230, 0.98) 0%, rgba(239, 230, 215, 1) 100%);
}

.auth-layout__utility,
.auth-layout__container {
  position: relative;
}

.auth-layout__utility {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.auth-layout__brand {
  display: flex;
  align-items: center;
  gap: 12px;
  text-decoration: none;
  color: inherit;
}

.auth-layout__brand-logo {
  width: 54px;
  height: 54px;
  object-fit: contain;
}

.auth-layout__brand-eyebrow {
  display: block;
  color: var(--kiosk-primary-strong);
  font-size: 0.72rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.auth-layout__brand-title {
  display: block;
  color: var(--kiosk-text);
  font-family: var(--kiosk-display-font);
  font-size: 1.2rem;
  line-height: 0.94;
  text-transform: uppercase;
}

.auth-layout__help {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  padding: 0 14px;
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 999px;
  background: rgba(255, 251, 244, 0.94);
  color: var(--kiosk-text);
  font-size: 0.86rem;
  font-weight: 800;
  box-shadow: var(--kiosk-shadow-soft);
  cursor: pointer;
}

.auth-layout__container {
  width: min(100%, 1180px);
  margin: 0 auto;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

:global(html.layout-stack) .auth-layout__container {
  align-items: stretch;
}

:global(html.layout-stack) .auth-layout__utility,
:global(html.viewport-phone) .auth-layout__utility,
:global(html.viewport-compact) .auth-layout__utility {
  align-items: flex-start;
  flex-direction: column;
}

:global(html.viewport-phone) .auth-layout,
:global(html.viewport-compact) .auth-layout {
  padding:
    calc(var(--kiosk-safe-top) + 14px)
    calc(var(--kiosk-safe-right) + 14px)
    calc(var(--kiosk-safe-bottom) + 14px)
    calc(var(--kiosk-safe-left) + 14px);
}

:global(html.viewport-compact) .auth-layout__help span {
  display: none;
}
</style>
