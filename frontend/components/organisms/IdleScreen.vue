<script setup lang="ts">
import { computed } from 'vue'
import { SUPPORTED_LANGUAGES } from 'shared/constants/index'
import { useUiStore } from '~/stores/ui.store'
import { useI18n } from '#imports'

const emit = defineEmits<{
  selectLanguage: [code: string]
  start: []
  manualStart: []
  help: []
}>()

const { t } = useI18n()
const uiStore = useUiStore()
const languages = SUPPORTED_LANGUAGES

const announcements = computed(() => [
  { icon: 'support_agent', text: t('idle.announcements.help') },
  { icon: 'lunch_dining', text: t('idle.announcements.special') },
  { icon: 'sell', text: t('idle.announcements.combo') },
  { icon: 'nutrition', text: t('idle.announcements.healthy') },
])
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

        <div class="idle-hero__support">
          <div class="idle-hero__poster-tag">
            <KioskIcon name="touch_app" size="sm" tone="lime" :filled="true" />
            <span>{{ t('receipt.cafeteria') }}</span>
          </div>
          <p>{{ t('idle.announcements.special') }}</p>
        </div>
      </header>

      <main class="idle-main kiosk-split-layout kiosk-split-layout--side-last">
        <section class="idle-entry kiosk-split-main">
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
            <div class="idle-actions__secondary">
              <KioskButton variant="secondary" size="large" icon="badge" block @click="emit('manualStart')">
                {{ t('auth.faceScan.enterId') }}
              </KioskButton>
              <KioskButton variant="secondary" size="large" icon="support_agent" block @click="emit('help')">
                {{ t('help.title') }}
              </KioskButton>
            </div>
          </div>
        </section>

        <aside class="idle-side kiosk-split-side">
          <div class="idle-side__panel idle-side__panel--teal">
            <span class="idle-side__label">{{ t('menu.popular') }}</span>
            <h3>{{ t('idle.announcements.special') }}</h3>
            <p>{{ t('idle.announcements.combo') }}</p>
          </div>

          <div class="idle-side__panel">
            <div v-for="(item, index) in announcements" :key="index" class="idle-info-row">
              <span class="idle-info-row__index">0{{ index + 1 }}</span>
              <KioskIcon :name="item.icon" size="sm" tone="accent" :filled="true" />
              <span class="idle-info-row__text">{{ item.text }}</span>
            </div>
          </div>
        </aside>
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
    linear-gradient(180deg, rgba(248, 242, 231, 0.98) 0%, rgba(239, 230, 215, 1) 100%);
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
.idle-entry,
.idle-side__panel {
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

.idle-hero__support {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 20rem;
  padding: 18px 20px;
  border-radius: 24px;
  background: linear-gradient(135deg, rgba(20, 110, 104, 0.94) 0%, rgba(16, 63, 60, 1) 100%);
  color: #fff9ef;
}

.idle-hero__poster-tag {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 34px;
  padding: 0 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  font-size: 0.76rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.idle-hero__support p {
  margin: 0;
  font-size: 0.92rem;
  font-weight: 700;
  line-height: 1.5;
}

.idle-main {
  --kiosk-side-width: 360px;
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
  background: linear-gradient(180deg, rgba(255, 253, 248, 0.98) 0%, rgba(243, 235, 224, 0.92) 100%);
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

.idle-actions__secondary {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.idle-side {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.idle-side__panel {
  padding: 18px;
}

.idle-side__panel--teal {
  background: linear-gradient(160deg, rgba(20, 110, 104, 0.94) 0%, rgba(16, 63, 60, 1) 100%);
  color: #fff9ef;
}

.idle-side__label {
  display: inline-flex;
  align-items: center;
  min-height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  font-size: 0.72rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.idle-side__panel h3 {
  margin: 14px 0 0;
  font-family: var(--kiosk-display-font);
  font-size: 2rem;
  line-height: 0.9;
  text-transform: uppercase;
}

.idle-side__panel p {
  margin: 10px 0 0;
  font-size: 0.92rem;
  font-weight: 700;
  line-height: 1.5;
}

.idle-info-row {
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr);
  gap: 10px;
  align-items: start;
  padding: 14px 0;
  border-bottom: 1px dashed rgba(209, 197, 180, 0.84);
}

.idle-info-row:last-child {
  border-bottom: 0;
}

.idle-info-row__index {
  color: var(--kiosk-primary-strong);
  font-family: var(--kiosk-display-font);
  font-size: 1.16rem;
  line-height: 0.95;
}

.idle-info-row__text {
  color: var(--kiosk-text);
  font-size: 0.92rem;
  font-weight: 700;
  line-height: 1.5;
}

:global(html.layout-stack) .idle-hero,
:global(html.layout-stack) .idle-actions__secondary,
:global(html.viewport-tablet-portrait) .idle-hero,
:global(html.viewport-tablet-portrait) .idle-language-grid,
:global(html.viewport-phone) .idle-language-grid,
:global(html.viewport-phone) .idle-actions__secondary,
:global(html.viewport-compact) .idle-language-grid,
:global(html.viewport-compact) .idle-actions__secondary {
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
