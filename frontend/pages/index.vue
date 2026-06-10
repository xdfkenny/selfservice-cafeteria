<template>
  <div class="kiosk-root">
    <!-- Attractor / Idle Screen -->
    <IdleScreen
      v-if="kioskStore.currentScreen === 'attractor' || kioskStore.isIdle"
      @start="handleStart"
      @help="helpVisible = true"
    />

    <!-- Welcome Screen (Language + Order Type) -->
    <WelcomeScreen
      v-else-if="showWelcome"
      @select-language="handleLanguageSelect"
    />

    <!-- Session Timeout Warning Modal -->
    <ClientOnly>
      <Transition name="modal-fade">
        <div
          v-if="showTimeoutWarning"
          class="timeout-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="timeout-title"
        >
          <div class="timeout-modal">
            <div class="timeout-modal__icon">
              <KioskIcon name="timer" size="xl" tone="warning" :filled="true" />
            </div>
            
            <h2 id="timeout-title" class="timeout-modal__title">
              {{ t('session.timeoutWarning') }}
            </h2>
            
            <p class="timeout-modal__message">
              {{ t('session.timeoutMessage', { seconds: kioskStore.sessionRemaining }) }}
            </p>
            
            <div class="timeout-modal__countdown">
              <span>{{ kioskStore.sessionRemaining }}</span>
              <small>{{ t('session.seconds') }}</small>
            </div>
            
            <div class="timeout-modal__actions">
              <KioskButton
                variant="primary"
                size="xlarge"
                icon="refresh"
                block
                @click="extendSession"
              >
                {{ t('session.continueOrdering') }}
              </KioskButton>
              
              <KioskButton
                variant="secondary"
                size="large"
                icon="logout"
                block
                @click="endSession"
              >
                {{ t('session.endSession') }}
              </KioskButton>
            </div>
          </div>
        </div>
      </Transition>

      <HelpModal
        :visible="helpVisible"
        @close="helpVisible = false"
        @call-staff="handleHelpCall"
        @return-home="handleReturnHome"
      />
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useHelpActions } from '~/composables/useHelpActions'
import { useKioskStore } from '~/stores/kiosk.store'
import { useUiStore } from '~/stores/ui.store'
import { useCartStore } from '~/stores/cart.store'
import { useCookie, useI18n, useNuxtApp, useRouter } from '#imports'

const router = useRouter()
const { $i18n } = useNuxtApp()
const { t } = useI18n()
const uiStore = useUiStore()
const kioskStore = useKioskStore()
const cartStore = useCartStore()
const { notifyStaff } = useHelpActions()
const languageCookie = useCookie<string>('kiosk-lang')
const helpVisible = ref(false)
const showWelcome = ref(false)

const i18n = $i18n as {
  locale: { value: string }
  setLocale?: (locale: string) => Promise<void> | void
}

const showTimeoutWarning = computed(() => {
  return kioskStore.shouldShowSessionWarning
})

function handleStart() {
  if (import.meta.client && document.fullscreenEnabled && !document.fullscreenElement) {
    void kioskStore.enterFullscreen()
  }

  // Transition from attractor to welcome
  kioskStore.isIdle = false
  showWelcome.value = true
  kioskStore.navigateTo('welcome')
}

async function handleLanguageSelect(code: string) {
  if (i18n.setLocale) {
    await i18n.setLocale(code)
  } else {
    i18n.locale.value = code
  }

  uiStore.setLanguage(code)
  languageCookie.value = code
  kioskStore.startSessionTimer()
  await router.push('/menu')
}

function extendSession() {
  kioskStore.extendSession()
}

function endSession() {
  cartStore.clearCart()
  kioskStore.stopSessionTimer()
  kioskStore.navigateTo('attractor')
  kioskStore.isIdle = true
  showWelcome.value = false
}

function handleHelpCall() {
  helpVisible.value = false
  notifyStaff()
}

function handleReturnHome() {
  helpVisible.value = false
  endSession()
}
</script>

<style scoped>
.kiosk-root {
  width: 100vw;
  height: 100vh;
  overflow: hidden;
}

/* Timeout Modal */
.timeout-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(8px);
}

.timeout-modal {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  width: min(520px, 90vw);
  padding: 40px 32px;
  border-radius: 24px;
  background: #ffffff;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.3);
  text-align: center;
}

.timeout-modal__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100px;
  height: 100px;
  border-radius: 999px;
  background: rgba(255, 140, 66, 0.12);
}

.timeout-modal__title {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: 2rem;
  font-weight: 900;
  text-transform: uppercase;
  color: var(--kiosk-text);
}

.timeout-modal__message {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
  line-height: 1.4;
}

.timeout-modal__countdown {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.timeout-modal__countdown span {
  font-family: var(--kiosk-display-font);
  font-size: 4rem;
  font-weight: 900;
  color: var(--kiosk-ember-strong);
  line-height: 1;
}

.timeout-modal__countdown small {
  font-size: 0.9rem;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--kiosk-text-muted);
}

.timeout-modal__actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  margin-top: 8px;
}

/* Transitions */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity var(--duration-slow) var(--ease-out-expo);
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
</style>
