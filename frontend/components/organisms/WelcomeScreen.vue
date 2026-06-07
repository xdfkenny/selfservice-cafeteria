<script setup lang="ts">
import { ref, computed } from 'vue'
import { SUPPORTED_LANGUAGES } from 'shared/constants/index'
import { useUiStore } from '~/stores/ui.store'
import { useKioskStore, type OrderType } from '~/stores/kiosk.store'
import { useI18n, useRouter } from '#imports'

const emit = defineEmits<{
  selectLanguage: [code: string]
  start: []
}>()

const { t } = useI18n()
const uiStore = useUiStore()
const kioskStore = useKioskStore()
const router = useRouter()

const selectedLanguage = ref<string | null>(null)
const selectedOrderType = ref<OrderType | null>(null)
const step = ref<'language' | 'order-type'>('language')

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

const orderTypes = computed(() => [
  {
    key: 'eat-in' as OrderType,
    icon: 'restaurant' as const,
    label: t('orderType.eatIn'),
    description: t('orderType.eatInDesc'),
    default: true,
  },
  {
    key: 'take-away' as OrderType,
    icon: 'shopping_bag' as const,
    label: t('orderType.takeAway'),
    description: t('orderType.takeAwayDesc'),
    default: false,
  },
  {
    key: 'drive-thru' as OrderType,
    icon: 'directions_car' as const,
    label: t('orderType.driveThru'),
    description: t('orderType.driveThruDesc'),
    default: false,
  },
])

function handleLanguageSelect(code: string) {
  selectedLanguage.value = code
  uiStore.setLanguage(code)
  
  // Auto-detect glow effect
  const lang = languages.find(l => l.code === code)
  if (lang) {
    // Simulate auto-detect highlight
  }
  
  // Move to order type selection
  step.value = 'order-type'
}

function handleOrderTypeSelect(type: OrderType) {
  selectedOrderType.value = type
  kioskStore.setOrderType(type)
  kioskStore.startSessionTimer()
  
  emit('start')
  router.push('/menu')
}

function handleBackToLanguage() {
  step.value = 'language'
  selectedLanguage.value = null
}
</script>

<template>
  <main class="welcome-screen" role="main" aria-label="Welcome screen">
    <!-- Brand Section (Top 30%) -->
    <section class="welcome-brand" aria-label="Brand welcome">
      <div class="welcome-brand__logo">
        <img
          src="/LOGO.png"
          alt="McDonald's"
          class="welcome-brand__logo-img"
        />
      </div>
      <h1 class="welcome-brand__title">
        {{ t('welcome.title') }}
      </h1>
      <p class="welcome-brand__subtitle">
        {{ t('welcome.subtitle') }}
      </p>
    </section>

    <!-- Language Selection (Middle 50%) -->
    <section v-if="step === 'language'" class="welcome-languages" aria-label="Language selection">
      <h2 class="welcome-section-title">{{ t('welcome.chooseLanguage') }}</h2>
      
      <div class="welcome-languages__grid" role="list">
        <button
          v-for="lang in languages"
          :key="lang.code"
          type="button"
          class="welcome-language-card"
          :class="{ 'is-selected': selectedLanguage === lang.code }"
          role="listitem"
          :aria-label="`${lang.nativeName} - ${lang.label}`"
          @click="handleLanguageSelect(lang.code)"
        >
          <FlagIcon :country-code="lang.flag" :size="48" class="welcome-language-card__flag" />
          <span class="welcome-language-card__native">{{ lang.nativeName }}</span>
          <span class="welcome-language-card__label">{{ lang.label }}</span>
        </button>
      </div>
    </section>

    <!-- Order Type Selection (After Language) -->
    <section v-else class="welcome-order-types" aria-label="Order type selection">
      <button
        type="button"
        class="welcome-back-button"
        @click="handleBackToLanguage"
      >
        <KioskIcon name="arrow_back" size="sm" />
        {{ t('common.back') }}
      </button>
      
      <h2 class="welcome-section-title">{{ t('welcome.orderTypeTitle') }}</h2>
      
      <div class="welcome-order-types__grid" role="list">
        <button
          v-for="orderType in orderTypes"
          :key="orderType.key"
          type="button"
          class="welcome-order-type-card"
          :class="{ 'is-default': orderType.default }"
          role="listitem"
          :aria-label="`${orderType.label} - ${orderType.description}`"
          @click="handleOrderTypeSelect(orderType.key)"
        >
          <span class="welcome-order-type-card__icon">
            <KioskIcon :name="orderType.icon" size="xl" tone="primary" :filled="true" />
          </span>
          <strong class="welcome-order-type-card__label">{{ orderType.label }}</strong>
          <span class="welcome-order-type-card__desc">{{ orderType.description }}</span>
          
          <span v-if="orderType.default" class="welcome-order-type-card__badge">
            {{ t('welcome.recommended') }}
          </span>
        </button>
      </div>
    </section>

    <!-- Accessibility Toggles (Bottom 20%) -->
    <footer class="welcome-accessibility" aria-label="Accessibility options">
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
  gap: 10px;
  min-height: 140px;
  padding: 20px 16px;
  border: 2px solid rgba(92, 109, 112, 0.14);
  border-radius: 16px;
  background: #ffffff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

.welcome-language-card:hover {
  transform: translateY(-4px);
  border-color: rgba(255, 140, 66, 0.4);
  box-shadow: 0 8px 24px rgba(255, 140, 66, 0.15);
}

.welcome-language-card:active {
  transform: scale(0.97);
}

.welcome-language-card.is-selected {
  border-color: var(--kiosk-ember);
  background: linear-gradient(135deg, rgba(255, 140, 66, 0.08), rgba(255, 242, 117, 0.12));
  box-shadow: 0 8px 24px rgba(255, 140, 66, 0.2);
}

.welcome-language-card__native {
  font-size: 1.2rem;
  font-weight: 800;
  color: var(--kiosk-text);
}

.welcome-language-card__label {
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

/* Order Type Selection */
.welcome-order-types {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 16px 0;
  position: relative;
}

.welcome-back-button {
  position: absolute;
  top: 0;
  left: 0;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  border: 1px solid rgba(92, 109, 112, 0.16);
  border-radius: 999px;
  background: #ffffff;
  color: var(--kiosk-text);
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
}

.welcome-back-button:hover {
  background: rgba(255, 140, 66, 0.08);
  border-color: rgba(255, 140, 66, 0.3);
}

.welcome-order-types__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
  max-width: 1000px;
  margin: 0 auto;
  width: 100%;
}

.welcome-order-type-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  min-height: 240px;
  padding: 32px 24px;
  border: 2px solid rgba(92, 109, 112, 0.14);
  border-radius: 16px;
  background: #ffffff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  position: relative;
  overflow: hidden;
}

.welcome-order-type-card:hover {
  transform: translateY(-6px);
  border-color: rgba(255, 140, 66, 0.4);
  box-shadow: 0 12px 32px rgba(255, 140, 66, 0.2);
}

.welcome-order-type-card:active {
  transform: scale(0.97);
}

.welcome-order-type-card.is-default {
  border-color: var(--kiosk-ember);
  background: linear-gradient(135deg, rgba(255, 140, 66, 0.06), rgba(255, 242, 117, 0.1));
}

.welcome-order-type-card__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 80px;
  height: 80px;
  border-radius: 999px;
  background: linear-gradient(135deg, rgba(255, 140, 66, 0.12), rgba(255, 242, 117, 0.2));
}

.welcome-order-type-card__label {
  font-size: 1.4rem;
  font-weight: 900;
  color: var(--kiosk-text);
}

.welcome-order-type-card__desc {
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
  text-align: center;
}

.welcome-order-type-card__badge {
  position: absolute;
  top: 12px;
  right: 12px;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--kiosk-ember);
  color: #ffffff;
  font-size: 0.72rem;
  font-weight: 900;
  text-transform: uppercase;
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
  border: 2px solid rgba(92, 109, 112, 0.16);
  border-radius: 999px;
  background: #ffffff;
  color: var(--kiosk-text);
  font-weight: 800;
  font-size: 0.92rem;
  cursor: pointer;
  transition: all 0.2s ease;
  min-height: 48px;
}

.welcome-accessibility-button:hover {
  border-color: rgba(255, 140, 66, 0.3);
  background: rgba(255, 140, 66, 0.04);
}

.welcome-accessibility-button.is-active {
  border-color: var(--kiosk-ember);
  background: linear-gradient(135deg, rgba(255, 140, 66, 0.1), rgba(255, 242, 117, 0.15));
  color: var(--kiosk-ember-strong);
}

/* Responsive */
:global(html.orientation-portrait) .welcome-screen {
  grid-template-rows: 25% 55% 20%;
}

:global(html.layout-stack) .welcome-languages__grid,
:global(html.viewport-phone) .welcome-languages__grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

:global(html.layout-stack) .welcome-order-types__grid,
:global(html.viewport-phone) .welcome-order-types__grid {
  grid-template-columns: 1fr;
}

:global(html.layout-stack) .welcome-order-type-card {
  min-height: 120px;
  flex-direction: row;
  padding: 20px;
}

:global(html.layout-stack) .welcome-brand__logo {
  width: 80px;
  height: 80px;
}

:global(html.layout-stack) .welcome-brand__title {
  font-size: clamp(1.8rem, 8vw, 3rem);
}
</style>
