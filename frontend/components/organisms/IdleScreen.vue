<script setup lang="ts">
import { Pointer, QuestionFilled, User } from '@element-plus/icons-vue'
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
  t('idle.announcements.help'),
  t('idle.announcements.special'),
  t('idle.announcements.combo'),
  t('idle.announcements.healthy'),
])
</script>

<template>
  <div class="idle-screen">
    <div class="idle-background" />

    <div class="idle-shell">
      <header class="idle-brand-band">
        <div class="idle-brand">
          <NuxtImg
            src="/logo-school.svg"
            alt="School Logo"
            width="88"
            height="88"
            fit="contain"
            class="idle-logo"
          />
          <div class="idle-brand-copy">
            <h1 class="idle-school-name">{{ t('receipt.school') }}</h1>
            <p class="idle-cafeteria-name">{{ t('receipt.cafeteria') }}</p>
          </div>
        </div>

        <div class="idle-languages">
          <p class="idle-language-title">{{ t('idle.chooseLanguage') }}</p>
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
      </header>

      <main class="idle-main kiosk-split-layout kiosk-split-layout--side-last">
        <section class="idle-entry-band kiosk-split-main">
          <div class="idle-entry-copy">
            <span class="kiosk-chip kiosk-chip--primary">{{ t('receipt.cafeteria') }}</span>
            <h2 class="idle-entry-title">{{ t('idle.tapToStart') }}</h2>
            <p class="idle-entry-subtitle">{{ t('idle.announcements.help') }}</p>
          </div>

          <div class="idle-actions">
            <button class="idle-start-btn" @click="emit('start')">
              <el-icon :size="28"><Pointer /></el-icon>
              <span>{{ t('idle.tapToStart') }}</span>
            </button>
            <div class="idle-secondary-actions">
              <button class="idle-secondary-btn" @click="emit('manualStart')">
                <el-icon :size="22"><User /></el-icon>
                <span>{{ t('auth.faceScan.enterId') }}</span>
              </button>
              <button class="idle-secondary-btn" @click="emit('help')">
                <el-icon :size="22"><QuestionFilled /></el-icon>
                <span>{{ t('help.title') }}</span>
              </button>
            </div>
          </div>
        </section>

        <section class="idle-info-band kiosk-split-side">
          <div v-for="(message, index) in announcements" :key="index" class="idle-info-row">
            <span class="idle-info-index">{{ index + 1 }}</span>
            <span class="idle-info-copy">{{ message }}</span>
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
  box-sizing: border-box;
  overflow-y: auto;
  overflow-x: hidden;
  z-index: 1000;
  padding:
    calc(var(--kiosk-safe-top) + 16px)
    calc(var(--kiosk-safe-right) + 16px)
    calc(var(--kiosk-safe-bottom) + 16px)
    calc(var(--kiosk-safe-left) + 16px);
  background: var(--kiosk-page-bg);
}

.idle-background {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgba(247, 249, 252, 0.96) 0%, rgba(238, 243, 248, 1) 100%);
}

.idle-shell {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 18px;
  width: min(1180px, 100%);
  margin: auto;
}

.idle-brand-band,
.idle-entry-band,
.idle-info-band {
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: var(--kiosk-radius-lg);
  background: rgba(255, 255, 255, 0.94);
  box-shadow: var(--kiosk-shadow-soft);
}

.idle-brand-band {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 24px;
}

.idle-brand {
  display: flex;
  align-items: center;
  gap: 16px;
}

.idle-brand-copy {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.idle-logo {
  flex-shrink: 0;
}

.idle-school-name {
  margin: 0;
  font-size: 2rem;
  font-weight: 900;
  color: var(--kiosk-text);
}

.idle-cafeteria-name {
  margin: 0;
  font-size: 1rem;
  font-weight: 800;
  color: var(--kiosk-primary-strong);
}

.idle-languages {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: min(520px, 100%);
}

.idle-language-title {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 800;
  color: var(--kiosk-text-muted);
}

.idle-language-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(110px, 1fr));
  gap: 12px;
}

.idle-main {
  --kiosk-side-width: 420px;
  align-items: stretch;
}

.idle-entry-band {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 28px;
  padding: 28px;
}

.idle-entry-copy {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.idle-entry-title {
  margin: 0;
  font-size: 2.1rem;
  font-weight: 900;
  color: var(--kiosk-text);
  line-height: 1.05;
}

.idle-entry-subtitle {
  margin: 0;
  max-width: 520px;
  font-size: 1rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

.idle-actions {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.idle-start-btn,
.idle-secondary-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  cursor: pointer;
}

.idle-start-btn {
  min-height: 74px;
  padding: 18px 24px;
  border: 1px solid rgba(22, 119, 255, 0.18);
  border-radius: 20px;
  background: var(--kiosk-primary);
  color: #fff;
  font-size: 1.2rem;
  font-weight: 900;
  box-shadow: 0 18px 38px rgba(22, 119, 255, 0.22);
}

.idle-secondary-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.idle-secondary-btn {
  min-height: 58px;
  padding: 0 18px;
  border: 1px solid var(--kiosk-border);
  border-radius: 16px;
  background: var(--kiosk-surface-soft);
  color: var(--kiosk-text);
  font-size: 0.98rem;
  font-weight: 800;
}

.idle-info-band {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px;
}

.idle-info-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 12px;
  border-radius: 16px;
  background: var(--kiosk-surface-soft);
}

.idle-info-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 999px;
  background: rgba(22, 119, 255, 0.1);
  color: var(--kiosk-primary-strong);
  font-size: 0.9rem;
  font-weight: 900;
  flex-shrink: 0;
}

.idle-info-copy {
  font-size: 0.96rem;
  font-weight: 700;
  line-height: 1.5;
  color: var(--kiosk-text);
}

:global(html.layout-stack) .idle-brand-band {
  flex-direction: column;
  align-items: stretch;
}

:global(html.layout-stack) .idle-languages {
  min-width: 0;
  width: 100%;
}

:global(html.viewport-tablet-portrait) .idle-language-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

:global(html.viewport-phone) .idle-language-grid,
:global(html.viewport-phone) .idle-secondary-actions {
  grid-template-columns: 1fr;
}

:global(html.viewport-phone) .idle-school-name {
  font-size: 1.6rem;
}

:global(html.viewport-phone) .idle-entry-title {
  font-size: 1.7rem;
}

:global(html.viewport-compact) .idle-brand {
  align-items: flex-start;
  flex-direction: column;
}
</style>
