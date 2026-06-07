<script setup lang="ts">
import { computed } from 'vue'
import { useUiStore } from '~/stores/ui.store'
import { useI18n } from '#imports'

const emit = defineEmits<{
  start: []
  help: []
}>()

const { t } = useI18n()
const uiStore = useUiStore()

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
</script>

<template>
  <main 
    class="attractor-screen" 
    role="main" 
    aria-label="Idle attractor screen"
    @click.self="emit('start')"
  >
    <!-- Full-screen visual background -->
    <div class="attractor-visual" aria-hidden="true">
      <img
        src="/images/cic/campus.jpg"
        alt="CIC Campus"
        class="attractor-visual__image"
      >
      <!-- Dark gradient overlay for text readability -->
      <div class="attractor-visual__gradient" />
      
      <!-- Ambient steam effects -->
      <div class="attractor-visual__steam attractor-visual__steam--one" />
      <div class="attractor-visual__steam attractor-visual__steam--two" />
      <div class="attractor-visual__steam attractor-visual__steam--three" />
      
      <!-- Promotional banner area (bottom 20%) -->
      <div class="attractor-visual__promo">
        <span class="attractor-visual__promo-text">
          {{ t('idle.promoText') }}
        </span>
      </div>
    </div>

    <!-- Content overlay -->
    <section class="attractor-content">
      <header class="attractor-header">
        <div class="attractor-brand">
          <img
            src="/LOGO.png"
            alt="McDonald's"
            class="attractor-brand__logo"
          >
        </div>

        <button
          type="button"
          class="attractor-help-button kiosk-touch-target"
          :aria-label="t('help.title')"
          @click.stop="emit('help')"
        >
          <KioskIcon name="support_agent" size="md" tone="primary" :filled="true" />
          <span>{{ t('help.title') }}</span>
        </button>
      </header>

      <div class="attractor-hero">
        <button
          type="button"
          class="attractor-start-button kiosk-cta-glow"
          :aria-label="t('idle.tapToStart')"
          @click.stop="emit('start')"
        >
          <span class="attractor-start-button__icon">
            <KioskIcon name="touch_app" :size="64" color="#ffffff" :filled="true" />
          </span>
          <span class="attractor-start-button__text">
            {{ t('idle.tapToStart') }}
          </span>
        </button>
      </div>

      <footer class="attractor-footer">
        <section class="attractor-accessibility" :aria-label="t('accessibility.title')">
          <button
            v-for="item in accessibilityActions"
            :key="item.key"
            type="button"
            class="attractor-accessibility-button kiosk-touch-target"
            :class="{ 'is-active': item.active }"
            :aria-pressed="item.active"
            @click.stop="item.action"
          >
            <KioskIcon 
              :name="item.icon" 
              size="md" 
              :tone="item.active ? 'primary' : 'steel'" 
              :filled="item.active" 
            />
            <span>{{ item.label }}</span>
          </button>
        </section>
      </footer>
    </section>
  </main>
</template>

<style scoped>
.attractor-screen {
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: #111111;
  color: #ffffff;
  isolation: isolate;
  cursor: pointer;
}

/* Visual Background */
.attractor-visual {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

.attractor-visual__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scale(1.02);
  animation: attractor-image-drift 16s ease-in-out infinite alternate;
}

/* Anti-burn-in: subtle pixel shifting */
@keyframes attractor-image-drift {
  0% {
    transform: scale(1.02) translate3d(0, 0, 0);
  }
  25% {
    transform: scale(1.03) translate3d(2px, -1px, 0);
  }
  50% {
    transform: scale(1.04) translate3d(-1px, 2px, 0);
  }
  75% {
    transform: scale(1.05) translate3d(1px, 1px, 0);
  }
  100% {
    transform: scale(1.06) translate3d(-2px, -1px, 0);
  }
}

/* Gradient overlay: bottom 40% dark for text readability */
.attractor-visual__gradient {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(
      180deg,
      rgba(0, 0, 0, 0.15) 0%,
      rgba(0, 0, 0, 0.05) 40%,
      rgba(0, 0, 0, 0.6) 70%,
      rgba(0, 0, 0, 0.85) 100%
    );
}

/* Steam effects */
.attractor-visual__steam {
  position: absolute;
  bottom: 36%;
  width: 16px;
  height: 160px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.24);
  filter: blur(14px);
  opacity: 0.58;
  animation: attractor-steam 6s ease-in-out infinite;
}

.attractor-visual__steam--one {
  left: 28%;
}

.attractor-visual__steam--two {
  left: 52%;
  animation-delay: 1.2s;
}

.attractor-visual__steam--three {
  left: 72%;
  animation-delay: 2s;
}

@keyframes attractor-steam {
  0%, 100% {
    transform: translateY(20px) scaleX(0.7);
    opacity: 0;
  }
  45% {
    transform: translateY(-120px) scaleX(1.7);
    opacity: 0.62;
  }
}

/* Promotional banner */
.attractor-visual__promo {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 20%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(180deg, transparent, rgba(0, 0, 0, 0.4));
  padding: 20px;
}

.attractor-visual__promo-text {
  font-size: 1.2rem;
  font-weight: 800;
  color: var(--kiosk-gold);
  text-align: center;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

/* Content Overlay */
.attractor-content {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-rows: auto 1fr auto;
  min-height: 100dvh;
  padding:
    calc(var(--kiosk-safe-top) + 32px)
    calc(var(--kiosk-safe-right) + 40px)
    calc(var(--kiosk-safe-bottom) + 40px)
    calc(var(--kiosk-safe-left) + 40px);
}

/* Header */
.attractor-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.attractor-brand {
  display: flex;
  align-items: center;
  gap: 18px;
}

.attractor-brand__logo {
  width: 86px;
  height: auto;
  max-height: 82px;
  object-fit: contain;
  filter: drop-shadow(0 12px 18px rgba(0, 0, 0, 0.28));
}

.attractor-help-button {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 12px 18px;
  border: 1px solid rgba(255, 255, 255, 0.34);
  border-radius: 999px;
  background: rgba(255, 253, 248, 0.94);
  color: var(--kiosk-slate);
  font-weight: 1000;
  font-size: 0.9rem;
  box-shadow: 0 18px 34px rgba(0, 0, 0, 0.18);
  backdrop-filter: blur(16px);
  cursor: pointer;
  transition: all 0.2s ease;
  min-height: 48px;
}

.attractor-help-button:hover {
  transform: translateY(-2px);
  background: #ffffff;
}

/* Hero */
.attractor-hero {
  align-self: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 28px;
  max-width: 820px;
  margin: 0 auto;
}

/* Touch to Start Button - positioned 200px from bottom per spec */
.attractor-start-button {
  display: inline-flex;
  align-items: center;
  gap: 22px;
  min-height: 110px;
  padding: 22px 34px;
  border: 0;
  border-radius: 999px;
  background: var(--kiosk-ember);
  color: #ffffff;
  font-family: var(--kiosk-display-font);
  font-size: clamp(3.4rem, 6vw, 6.8rem);
  font-weight: 900;
  line-height: 0.85;
  text-align: left;
  text-transform: uppercase;
  box-shadow: 0 24px 60px rgba(255, 140, 66, 0.35);
  cursor: pointer;
  transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1);
  animation: attractor-pulse 2s ease-in-out infinite;
}

@keyframes attractor-pulse {
  0%, 100% {
    box-shadow: 0 24px 60px rgba(255, 140, 66, 0.35);
  }
  50% {
    box-shadow: 0 24px 60px rgba(255, 140, 66, 0.55), 0 0 40px rgba(255, 140, 66, 0.3);
  }
}

.attractor-start-button:active {
  transform: scale(0.97);
}

.attractor-start-button__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 92px;
  height: 92px;
  border-radius: 999px;
  background: rgba(72, 74, 71, 0.28);
  flex-shrink: 0;
}

/* Footer */
.attractor-footer {
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.attractor-accessibility {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
}

.attractor-accessibility-button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  border: 1px solid rgba(255, 255, 255, 0.34);
  border-radius: 999px;
  background: rgba(255, 253, 248, 0.94);
  color: var(--kiosk-slate);
  font-weight: 1000;
  font-size: 0.9rem;
  box-shadow: 0 18px 34px rgba(0, 0, 0, 0.18);
  backdrop-filter: blur(16px);
  cursor: pointer;
  transition: all 0.2s ease;
  min-height: 48px;
}

.attractor-accessibility-button:hover {
  background: #ffffff;
  transform: translateY(-2px);
}

.attractor-accessibility-button.is-active {
  border-color: rgba(255, 140, 66, 0.4);
  background: linear-gradient(135deg, #fff275, #ffe066);
  color: var(--kiosk-slate);
}

/* Responsive */
:global(html.orientation-portrait) .attractor-content {
  padding-inline: calc(var(--kiosk-safe-left) + 40px) calc(var(--kiosk-safe-right) + 40px);
}

:global(html.orientation-portrait) .attractor-hero {
  justify-items: stretch;
  max-width: none;
}

:global(html.orientation-portrait) .attractor-start-button {
  width: 100%;
  justify-content: center;
  text-align: center;
}

:global(html.layout-stack) .attractor-content,
:global(html.viewport-phone) .attractor-content,
:global(html.viewport-compact) .attractor-content {
  padding:
    calc(var(--kiosk-safe-top) + 18px)
    calc(var(--kiosk-safe-right) + 16px)
    calc(var(--kiosk-safe-bottom) + 18px)
    calc(var(--kiosk-safe-left) + 16px);
}

:global(html.layout-stack) .attractor-brand__logo {
  width: 64px;
}

:global(html.layout-stack) .attractor-start-button {
  min-height: 88px;
  padding: 18px 22px;
  font-size: clamp(2.4rem, 12vw, 4.2rem);
}

:global(html.layout-stack) .attractor-start-button__icon {
  width: 64px;
  height: 64px;
}
</style>
