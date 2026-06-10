<script setup lang="ts">
import { ref, computed } from 'vue'
import { SUPPORTED_LANGUAGES } from 'shared/constants/index'
import { useUiStore } from '~/stores/ui.store'
import { useI18n } from '#imports'


const FIRST_LANG_INDEX = 0

const emit = defineEmits<{
  selectLanguage: [code: string]
}>()

const { t } = useI18n()
const uiStore = useUiStore()

const selectedLanguage = ref<string | null>(null)

const languages = SUPPORTED_LANGUAGES

const accessibilityActions = computed(() => [
  {
    key: 'contrast',
    icon: 'contrast' as const,
    label: t('accessibility.highContrast'),
    active: uiStore.isHighContrast,
    action: uiStore.toggleHighContrast,
  },
  {
    key: 'text',
    icon: 'format_size' as const,
    label: t('accessibility.largeText'),
    active: uiStore.isLargeText,
    action: uiStore.toggleLargeText,
  },
  {
    key: 'audio',
    icon: uiStore.isAudioEnabled ? 'volume_up' as const : 'volume_off' as const,
    label: uiStore.isAudioEnabled ? t('accessibility.mute') : t('accessibility.unmute'),
    active: uiStore.isAudioEnabled,
    action: uiStore.toggleAudio,
  },
])

function handleLanguageSelect(code: string) {
  selectedLanguage.value = code
  emit('selectLanguage', code)
}
</script>

<template>
  <main class="welcome-screen" role="main" aria-label="Welcome screen">
    <!-- Brand Section (Top 30%) -->
    <section class="welcome-brand" aria-label="Brand welcome">
      <div class="welcome-brand__logo animate-fade-in">
        <img
          src="/LOGO.png"
          alt="McDonald's"
          class="welcome-brand__logo-img"
        >
      </div>
      <h1 class="welcome-brand__title animate-fade-in">
        {{ t('welcome.title') }}
      </h1>
      <p class="welcome-brand__subtitle animate-fade-in">
        {{ t('welcome.subtitle') }}
      </p>
    </section>

    <!-- Language Selection -->
    <section class="welcome-languages" aria-label="Language selection">
      <h2 class="welcome-section-title">{{ t('welcome.chooseLanguage') }}</h2>
      
      <div class="welcome-languages__grid stagger-children" role="list">
        <button
          v-for="(lang, index) in languages"
          :key="lang.code"
          type="button"
          class="welcome-language-card"
          :class="{ 'is-selected': selectedLanguage === lang.code, 'animate-pulse-guide': index === FIRST_LANG_INDEX }"
          role="listitem"
          :aria-label="`${lang.nativeName} - ${lang.label}`"
          @click="handleLanguageSelect(lang.code)"
        >
          <FlagIcon :country-code="lang.flag" :size="36" class="welcome-language-card__flag" />
          <span class="welcome-language-card__native">{{ lang.nativeName }}</span>
          <span class="welcome-language-card__label">{{ lang.label }}</span>
        </button>
      </div>
    </section>

    <!-- Accessibility Toggles (Bottom 20%) -->
    <footer class="welcome-accessibility stagger-children-fast" aria-label="Accessibility options">
      <button
        v-for="item in accessibilityActions"
        :key="item.key"
        type="button"
        class="welcome-accessibility-button"
        :class="{ 'is-active': item.active }"
        :aria-pressed="item.active"
        @click="item.action"
      >
        <KioskIcon :name="item.icon" size="md" :tone="item.active ? 'primary' : 'steel'" :filled="item.active" />
        <span>{{ item.label }}</span>
      </button>
    </footer>
  </main>
</template>

<style scoped>
.welcome-screen {
  display: grid;
  grid-template-rows: 30% 50% 20%;
  min-height: 100dvh;
  padding:
    calc(var(--kiosk-safe-top) + 24px)
    calc(var(--kiosk-safe-right) + 40px)
    calc(var(--kiosk-safe-bottom) + 24px)
    calc(var(--kiosk-safe-left) + 40px);
  background:
    linear-gradient(135deg, rgba(255, 242, 117, 0.15), rgba(255, 140, 66, 0.08)),
    #fbf7f0;
  color: var(--kiosk-text);
}

/* Brand Section */
.welcome-brand {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  text-align: center;
}

.welcome-brand__logo {
  width: 120px;
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.welcome-brand__logo-img {
  width: 100%;
  height: auto;
  max-height: 120px;
  object-fit: contain;
  filter: drop-shadow(0 8px 16px rgba(0, 0, 0, 0.1));
}

.welcome-brand__title {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: clamp(2.5rem, 5vw, 4.8rem);
  font-weight: 900;
  line-height: 1;
  text-transform: uppercase;
  color: var(--kiosk-text);
}

.welcome-brand__subtitle {
  margin: 0;
  font-size: clamp(1rem, 2vw, 1.4rem);
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

/* Section Title */
.welcome-section-title {
  margin: 0 0 16px;
  font-family: var(--kiosk-display-font);
  font-size: clamp(1.2rem, 2.5vw, 1.8rem);
  font-weight: 800;
  text-transform: uppercase;
  text-align: center;
  color: var(--kiosk-text-muted);
}

/* Language Selection */
.welcome-languages {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 16px 0;
}

.welcome-languages__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  max-width: 900px;
  margin: 0 auto;
  width: 100%;
}

.welcome-language-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 100px;
  padding: 14px 12px;
  border: none;
  border-radius: 16px;
  background: #ffffff;
  box-shadow:
    0 0 0 2px rgba(92, 109, 112, 0.14),
    0 4px 12px rgba(0, 0, 0, 0.06);
  cursor: pointer;
  transition: all 0.2s var(--ease-spring);
}

.welcome-language-card:hover {
  transform: translateY(-4px);
  box-shadow:
    0 0 0 2px rgba(255, 140, 66, 0.4),
    0 8px 24px rgba(255, 140, 66, 0.15);
}

.welcome-language-card:active {
  transform: scale(0.97);
}

.welcome-language-card.is-selected {
  box-shadow:
    0 0 0 2px var(--kiosk-ember),
    0 8px 24px rgba(255, 140, 66, 0.2);
  background: linear-gradient(135deg, rgba(255, 140, 66, 0.08), rgba(255, 242, 117, 0.12));
}

.welcome-language-card__native {
  font-size: 1rem;
  font-weight: 800;
  color: var(--kiosk-text);
  text-align: center;
  line-height: 1.2;
}

.welcome-language-card__label {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
  text-align: center;
  line-height: 1.1;
}

/* Accessibility */
.welcome-accessibility {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  flex-wrap: wrap;
}

.welcome-accessibility-button {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 14px 24px;
  border: none;
  border-radius: 999px;
  background: #ffffff;
  color: var(--kiosk-text);
  font-weight: 800;
  font-size: 0.92rem;
  cursor: pointer;
  box-shadow:
    0 0 0 2px rgba(92, 109, 112, 0.16),
    0 4px 12px rgba(0, 0, 0, 0.06);
  transition: all 0.2s var(--ease-spring);
  min-height: 48px;
}

.welcome-accessibility-button:hover {
  box-shadow:
    0 0 0 2px rgba(255, 140, 66, 0.3),
    0 8px 20px rgba(255, 140, 66, 0.12);
  background: rgba(255, 140, 66, 0.04);
}

.welcome-accessibility-button.is-active {
  box-shadow:
    0 0 0 2px var(--kiosk-ember),
    0 8px 20px rgba(255, 140, 66, 0.18);
  background: linear-gradient(135deg, rgba(255, 140, 66, 0.1), rgba(255, 242, 117, 0.15));
  color: var(--kiosk-ember-strong);
}

/* Responsive */
</style>

<style>
html.orientation-portrait .welcome-screen {
  grid-template-rows: 25% 55% 20%;
}

html.layout-stack .welcome-languages__grid,
html.viewport-phone .welcome-languages__grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

html.layout-stack .welcome-brand__logo {
  width: 80px;
  height: 80px;
}

html.layout-stack .welcome-brand__title {
  font-size: clamp(1.8rem, 8vw, 3rem);
}
</style>
