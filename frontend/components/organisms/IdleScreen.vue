<script setup lang="ts">
import { SUPPORTED_LANGUAGES } from 'shared/constants/index'
import { useUiStore } from '~/stores/ui.store'
import { useI18n } from '#imports'

const emit = defineEmits<{
  selectLanguage: [code: string]
  start: []
  help: []
}>()

const { t } = useI18n()
const uiStore = useUiStore()
const languages = SUPPORTED_LANGUAGES


</script>

<template>
  <div class="idle-screen">
    <div class="idle-screen__backdrop" />

    <div class="idle-shell">
      <header class="idle-hero">
        <div class="idle-hero__brand">
          <NuxtImg src="/logo-school.svg" alt="School Logo" width="96" height="96" fit="contain" class="idle-hero__logo" />
          <div class="idle-hero__brand-copy">
            <span class="idle-hero__eyebrow">{{ t('receipt.cafeteria') }}</span>
            <h1 class="idle-hero__title">{{ t('receipt.school') }}</h1>
            <p class="idle-hero__subtitle">{{ t('idle.tapToStart') }}</p>
          </div>
        </div>
      </header>

      <main class="idle-main">
        <section class="idle-entry">
          <div class="idle-entry__copy">
            <span class="kiosk-chip kiosk-chip--primary">{{ t('idle.chooseLanguage') }}</span>
            <h2 class="idle-entry__title">{{ t('idle.tapToStart') }}</h2>
            <p class="idle-entry__text">{{ t('idle.announcements.help') }}</p>
          </div>

          <div class="idle-language-panel">
            <div class="idle-language-panel__header">
              <KioskIcon name="language" size="sm" tone="steel" :filled="true" />
              <span>{{ t('idle.chooseLanguage') }}</span>
            </div>
            <div class="idle-language-grid">
              <LanguageOption
                v-for="lang in languages"
                :key="lang.code"
                :language="lang"
                :active="uiStore.activeLanguage === lang.code"
                @select="emit('selectLanguage', lang.code)"
              />
            </div>
          </div>

          <div class="idle-actions">
            <KioskButton variant="primary" size="xlarge" icon="touch_app" block @click="emit('start')">
              {{ t('idle.tapToStart') }}
            </KioskButton>
            <KioskButton variant="secondary" size="large" icon="support_agent" block @click="emit('help')">
              {{ t('help.title') }}
            </KioskButton>
          </div>
        </section>
      </main>
    </div>
  </div>
</template>

<style scoped>
.idle-screen {
  position: fixed;
  inset: 0;
  z-index: 1000;
  overflow: auto;
  padding:
    calc(var(--kiosk-safe-top) + 16px)
    calc(var(--kiosk-safe-right) + 16px)
    calc(var(--kiosk-safe-bottom) + 16px)
    calc(var(--kiosk-safe-left) + 16px);
}

.idle-screen__backdrop {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at top left, rgba(183, 255, 69, 0.14), transparent 24%),
    radial-gradient(circle at 86% 14%, rgba(20, 110, 104, 0.16), transparent 26%),
    rgba(248, 242, 231, 0.98);
}

.idle-shell {
  position: relative;
  width: min(1220px, 100%);
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.idle-hero,
.idle-entry {
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 32px;
  background: rgba(255, 251, 244, 0.95);
  box-shadow: var(--kiosk-shadow-soft);
}

.idle-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 24px;
}

.idle-hero__brand {
  display: flex;
  align-items: center;
  gap: 18px;
}

.idle-hero__logo {
  flex-shrink: 0;
}

.idle-hero__eyebrow {
  display: inline-block;
  color: var(--kiosk-primary-strong);
  font-size: 0.76rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.idle-hero__title {
  margin: 8px 0 0;
  font-family: var(--kiosk-display-font);
  font-size: clamp(2.4rem, 5vw, 4.6rem);
  line-height: 0.9;
  text-transform: uppercase;
  color: var(--kiosk-text);
}

.idle-hero__subtitle {
  margin: 10px 0 0;
  color: var(--kiosk-text-muted);
  font-size: 1rem;
  font-weight: 700;
}

.idle-main {
  align-items: stretch;
}

.idle-entry {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 26px;
}

.idle-entry__title {
  margin: 10px 0 0;
  font-family: var(--kiosk-display-font);
  font-size: clamp(2rem, 4vw, 3.5rem);
  line-height: 0.92;
  text-transform: uppercase;
  color: var(--kiosk-text);
}

.idle-entry__text {
  margin: 10px 0 0;
  max-width: 40rem;
  color: var(--kiosk-text-muted);
  font-size: 1rem;
  font-weight: 700;
}

.idle-language-panel {
  padding: 18px;
  border-radius: 28px;
  background: rgba(255, 253, 248, 0.98);
  border: 1px solid rgba(209, 197, 180, 0.82);
}

.idle-language-panel__header {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  color: var(--kiosk-text-muted);
  font-size: 0.84rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.idle-language-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.idle-actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

:global(html.layout-stack) .idle-hero,
:global(html.viewport-tablet-portrait) .idle-hero,
:global(html.viewport-tablet-portrait) .idle-language-grid,
:global(html.viewport-phone) .idle-language-grid,
:global(html.viewport-compact) .idle-language-grid {
  grid-template-columns: 1fr;
}

:global(html.layout-stack) .idle-hero,
:global(html.viewport-phone) .idle-hero,
:global(html.viewport-compact) .idle-hero {
  flex-direction: column;
  align-items: flex-start;
}

:global(html.viewport-tablet-portrait) .idle-language-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
</style>
