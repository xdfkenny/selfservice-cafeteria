<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from '#imports'

defineProps<{
  amountLabel: string
  resetKey: number
  currentAttempts: number
  maxAttempts: number
}>()

const emit = defineEmits<{
  complete: [pin: string]
  back: []
  lockout: []
  reset: []
  staffHelp: []
  captured: [payload: { error: unknown; info: string }]
}>()

const { t } = useI18n()
const pinKeypadRef = ref<{ triggerError: () => void; clearAll: () => void } | null>(null)

function triggerError() {
  pinKeypadRef.value?.triggerError()
}

function clearAll() {
  pinKeypadRef.value?.clearAll()
}

defineExpose({ triggerError, clearAll })
</script>

<template>
  <section class="checkout-pin-step">
    <div class="checkout-pin-step__heading">
      <span>{{ t('checkout.steps.verify') }}</span>
      <h2>{{ t('checkout.verifyPin') }}</h2>
      <p>{{ t('checkout.verifyHint') }}</p>
    </div>

    <div class="checkout-pin-step__amount kiosk-card" aria-live="polite">
      <KioskIcon name="lock" size="md" tone="primary" :filled="true" />
      <span>{{ t('checkout.amountDue') }}</span>
      <strong>{{ amountLabel }}</strong>
    </div>

    <KioskErrorBoundary
      :reset-key="resetKey"
      :eyebrow="t('checkout.steps.verify')"
      :title="t('recovery.checkout.title')"
      :description="t('recovery.checkout.description')"
      :retry-label="t('recovery.actions.retryPayment')"
      :secondary-label="t('common.back')"
      secondary-icon="arrow_back"
      :staff-label="t('help.callStaff')"
      @reset="emit('reset')"
      @secondary="emit('back')"
      @staff-help="emit('staffHelp')"
      @captured="emit('captured', $event)"
    >
      <PinKeypad
        :key="resetKey"
        ref="pinKeypadRef"
        :min-digits="4"
        :max-digits="6"
        :current-attempts="currentAttempts"
        :max-attempts="maxAttempts"
        @complete="emit('complete', $event)"
        @back="emit('back')"
        @lockout="emit('lockout')"
      />
    </KioskErrorBoundary>
  </section>
</template>

<style scoped>
.checkout-pin-step {
  display: flex;
  min-height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 26px;
  text-align: center;
}

.checkout-pin-step__heading {
  max-width: 760px;
}

.checkout-pin-step__heading span,
.checkout-pin-step__amount span {
  display: block;
  color: var(--kiosk-ember-strong);
  font-size: 0.78rem;
  font-weight: 1000;
  line-height: 1.1;
  text-transform: uppercase;
}

.checkout-pin-step__heading h2 {
  margin: 4px 0 0;
  color: var(--kiosk-text);
  font-family: var(--kiosk-display-font);
  font-size: 4.2rem;
  font-weight: 900;
  line-height: 0.88;
  text-transform: uppercase;
  text-wrap: balance;
}

.checkout-pin-step__heading p {
  margin: 10px 0 0;
  color: var(--kiosk-text-muted);
  font-size: 1.05rem;
  font-weight: 800;
  line-height: 1.35;
}

.checkout-pin-step__amount {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  padding: 16px 22px;
}

.checkout-pin-step__amount strong {
  color: var(--kiosk-ember-strong);
  font-family: var(--kiosk-display-font);
  font-size: 2.6rem;
  font-weight: 900;
  line-height: 0.9;
}
</style>

<style>
html.layout-stack .checkout-pin-step__heading h2,
html.viewport-phone .checkout-pin-step__heading h2,
html.viewport-compact .checkout-pin-step__heading h2 {
  font-size: 2.8rem;
}

html.viewport-phone .checkout-pin-step__amount,
html.viewport-compact .checkout-pin-step__amount {
  align-items: flex-start;
  flex-direction: column;
}
</style>
