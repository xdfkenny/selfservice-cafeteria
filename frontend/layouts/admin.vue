<template>
  <div class="admin-layout">
    <div class="admin-layout__backdrop" />

    <header class="admin-layout__bar no-print">
      <NuxtLink to="/" class="admin-layout__brand" aria-label="Kiosk home">
        <img src="/logo-school.svg" alt="School Logo" class="admin-layout__logo" >
        <div>
          <span class="admin-layout__eyebrow">{{ t('admin.faces.kicker') }}</span>
          <strong class="admin-layout__title">{{ t('receipt.cafeteria') }}</strong>
        </div>
      </NuxtLink>

      <div class="admin-layout__actions">
        <button class="admin-layout__chip" type="button" @click="router.push('/')">
          <KioskIcon name="storefront" size="sm" tone="lime" :filled="true" />
          <span>{{ t('admin.faces.kiosk') }}</span>
        </button>
        <button class="admin-layout__chip" type="button" @click="helpVisible = true">
          <KioskIcon name="support_agent" size="sm" tone="accent" :filled="true" />
          <span>{{ t('help.title') }}</span>
        </button>
      </div>
    </header>

    <main class="admin-layout__main">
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
import { useI18n, useRouter } from '#imports'

const router = useRouter()
const { t } = useI18n()
const helpVisible = ref(false)

function returnHomeFromHelp() {
  helpVisible.value = false
  router.push('/')
}
</script>

<style scoped>
.admin-layout {
  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  padding:
    var(--kiosk-safe-top)
    var(--kiosk-safe-right)
    var(--kiosk-safe-bottom)
    var(--kiosk-safe-left);
  overflow: hidden;
  color: var(--kiosk-text);
}

.admin-layout__backdrop {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(120deg, rgba(20, 110, 104, 0.18), transparent 34%),
    linear-gradient(180deg, rgba(247, 241, 230, 0.98), rgba(239, 230, 215, 1));
}

.admin-layout__bar,
.admin-layout__main {
  position: relative;
}

.admin-layout__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  min-height: 74px;
  padding: 14px 22px;
  border-bottom: 1px solid rgba(209, 197, 180, 0.82);
  background: rgba(255, 251, 244, 0.78);
  backdrop-filter: blur(18px);
  z-index: 10;
}

.admin-layout__brand {
  display: flex;
  align-items: center;
  gap: 12px;
  color: inherit;
  text-decoration: none;
}

.admin-layout__logo {
  width: 58px;
  height: 58px;
  object-fit: contain;
}

.admin-layout__eyebrow {
  display: block;
  color: var(--kiosk-primary-strong);
  font-size: 0.72rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.admin-layout__title {
  display: block;
  margin-top: 3px;
  font-family: var(--kiosk-display-font);
  font-size: 1.28rem;
  line-height: 0.94;
  text-transform: uppercase;
}

.admin-layout__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
}

.admin-layout__chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  padding: 0 14px;
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 999px;
  background: rgba(255, 251, 244, 0.96);
  color: var(--kiosk-text);
  font-size: 0.84rem;
  font-weight: 900;
  box-shadow: var(--kiosk-shadow-soft);
  cursor: pointer;
}

.admin-layout__main {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: var(--kiosk-main-padding);
}

:global(html.layout-stack) .admin-layout__bar,
:global(html.viewport-phone) .admin-layout__bar,
:global(html.viewport-compact) .admin-layout__bar {
  align-items: flex-start;
  flex-direction: column;
}

:global(html.viewport-compact) .admin-layout__chip span,
:global(html.viewport-compact) .admin-layout__brand > div {
  display: none;
}
</style>
