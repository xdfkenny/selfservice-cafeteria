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
    <!-- Background gradient -->
    <div class="attractor-bg" aria-hidden="true">
      <div class="attractor-bg__gradient animate-gradient-shift" />
      <div class="attractor-bg__glow" />
      <div class="attractor-bg__pattern" />
    </div>

    <!-- Content overlay -->
    <section class="attractor-content">
      <header class="attractor-header">
        <div class="attractor-brand" />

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
        <div class="attractor-logo animate-float">
          <img
            src="/LOGO.png"
            alt="Cafetines Escolares Meriandes"
            class="attractor-logo__img"
          >
        </div>

        <button
          type="button"
          class="attractor-start-button"
          :aria-label="t('idle.tapToStart')"
          @click.stop="emit('start')"
        >
          <span class="attractor-start-button__text">
            {{ t('idle.tapToStart') }}
          </span>
        </button>
      </div>

      <footer class="attractor-footer">
        <section class="attractor-accessibility stagger-children-fast" :aria-label="t('accessibility.title')">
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
              tone="steel"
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
  background: #1a0a0a;
  color: #ffffff;
  isolation: isolate;
  cursor: pointer;
}

/* Background */
.attractor-bg {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

.attractor-bg__gradient {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 140% 60% at 50% 30%, rgba(218, 41, 28, 0.35) 0%, transparent 70%),
    radial-gradient(ellipse 100% 50% at 50% 100%, rgba(0, 0, 0, 0.6) 0%, transparent 80%),
    linear-gradient(180deg, #2a0f0f 0%, #1a0a0a 40%, #0d0505 100%);
}

.attractor-bg__glow {
  position: absolute;
  top: 35%;
  left: 50%;
  width: 600px;
  height: 600px;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 199, 44, 0.08) 0%, transparent 70%);
  pointer-events: none;
}

.attractor-bg__pattern {
  position: absolute;
  inset: 0;
  opacity: 0.03;
  background-image:
    radial-gradient(circle at 25% 25%, #ffffff 1px, transparent 1px),
    radial-gradient(circle at 75% 75%, #ffffff 1px, transparent 1px);
  background-size: 60px 60px;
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
  justify-content: flex-end;
  gap: 24px;
}

.attractor-brand {
  display: flex;
  align-items: center;
  gap: 18px;
}

.attractor-help-button {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 12px 18px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(12px);
  color: rgba(255, 255, 255, 0.85);
  font-weight: 800;
  font-size: 0.9rem;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
  cursor: pointer;
  transition: all 0.2s var(--ease-spring);
  min-height: 48px;
}

.attractor-help-button:hover {
  background: rgba(0, 0, 0, 0.55);
  transform: translateY(-2px);
}

/* Hero */
.attractor-hero {
  align-self: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 48px;
  margin: 0 auto;
}

.attractor-logo {
  display: flex;
  align-items: center;
  justify-content: center;
}

.attractor-logo__img {
  width: 280px;
  height: auto;
  object-fit: contain;
  filter: drop-shadow(0 16px 40px rgba(0, 0, 0, 0.4));
}

/* Touch to Start Button */
.attractor-start-button {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 72px;
  padding: 18px 48px;
  border: 2px solid rgba(255, 199, 44, 0.6);
  border-radius: 50px;
  background: rgba(218, 41, 28, 0.85);
  backdrop-filter: blur(8px);
  color: #ffffff;
  font-family: var(--kiosk-display-font);
  font-size: clamp(1.6rem, 3vw, 2.8rem);
  font-weight: 900;
  line-height: 1;
  text-align: center;
  text-transform: uppercase;
  letter-spacing: 1px;
  box-shadow: 0 12px 40px rgba(218, 41, 28, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.15);
  cursor: pointer;
  transition: transform 0.18s var(--ease-spring-soft);
}

.attractor-start-button::after {
  content: '';
  position: absolute;
  inset: -10px;
  z-index: -1;
  border-radius: inherit;
  background: rgba(255, 199, 44, 0.18);
  pointer-events: none;
  animation: pulse-guide 2.2s var(--ease-out-expo) infinite;
}

.attractor-start-button:hover {
  background: rgba(218, 41, 28, 0.95);
  transform: translateY(-2px);
}

.attractor-start-button:active {
  transform: scale(0.97);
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
  padding: 10px 18px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.3);
  backdrop-filter: blur(12px);
  color: rgba(255, 255, 255, 0.7);
  font-weight: 800;
  font-size: 0.85rem;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
  cursor: pointer;
  transition: all 0.2s var(--ease-spring);
  min-height: 42px;
}

.attractor-accessibility-button:hover {
  background: rgba(0, 0, 0, 0.45);
  color: #ffffff;
  transform: translateY(-2px);
}

.attractor-accessibility-button.is-active {
  border-color: rgba(255, 199, 44, 0.5);
  background: rgba(255, 199, 44, 0.15);
  color: #ffd74b;
}

/* Responsive */
</style>

<style>
html.orientation-portrait .attractor-content {
  padding-inline: calc(var(--kiosk-safe-left) + 40px) calc(var(--kiosk-safe-right) + 40px);
}

html.orientation-portrait .attractor-hero {
  justify-items: stretch;
  max-width: none;
}

html.orientation-portrait .attractor-start-button {
  width: 100%;
  justify-content: center;
  text-align: center;
}

html.layout-stack .attractor-content,
html.viewport-phone .attractor-content,
html.viewport-compact .attractor-content {
  padding:
    calc(var(--kiosk-safe-top) + 18px)
    calc(var(--kiosk-safe-right) + 16px)
    calc(var(--kiosk-safe-bottom) + 18px)
    calc(var(--kiosk-safe-left) + 16px);
}

html.layout-stack .attractor-logo__img {
  width: 200px;
}

html.layout-stack .attractor-hero {
  gap: 32px;
}

html.layout-stack .attractor-start-button {
  min-height: 60px;
  padding: 14px 32px;
  font-size: clamp(1.4rem, 6vw, 2.2rem);
}
</style>
