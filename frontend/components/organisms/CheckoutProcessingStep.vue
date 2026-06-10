<script setup lang="ts">
import { useI18n } from '#imports'

defineProps<{
  hint: string
}>()

const { t } = useI18n()
</script>

<template>
  <section class="checkout-processing-step" role="status" aria-live="polite" aria-busy="true">
    <div class="checkout-processing-step__mark">
      <KioskIcon name="autorenew" size="xl" tone="primary" :filled="true" class="animate-spin" />
    </div>
    <h2>{{ t('checkout.processing') }}</h2>
    <p>{{ hint }}</p>
    <div class="checkout-processing-step__bar" role="progressbar" :aria-label="t('checkout.processing')">
      <span />
    </div>
  </section>
</template>

<style scoped>
.checkout-processing-step {
  display: flex;
  width: min(620px, 100%);
  min-height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin: 0 auto;
  text-align: center;
}

.checkout-processing-step__mark {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 132px;
  height: 132px;
  border-radius: 999px;
  background: rgba(255, 140, 66, 0.12);
}

.checkout-processing-step__mark::before {
  content: '';
  position: absolute;
  inset: -20px;
  border: 3px solid var(--kiosk-ember);
  border-radius: 50%;
  animation: processing-pulse 1.5s var(--ease-in-out) infinite;
}

.checkout-processing-step h2 {
  margin: 4px 0 0;
  color: var(--kiosk-text);
  font-family: var(--kiosk-display-font);
  font-size: 4.2rem;
  font-weight: 900;
  line-height: 0.88;
  text-transform: uppercase;
  text-wrap: balance;
}

.checkout-processing-step p {
  margin: 0;
  color: var(--kiosk-text-muted);
  font-size: 1.05rem;
  font-weight: 800;
  line-height: 1.35;
}

.checkout-processing-step__bar {
  width: min(420px, 100%);
  height: 12px;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(92, 109, 112, 0.14);
}

.checkout-processing-step__bar span {
  display: block;
  width: 46%;
  height: 100%;
  border-radius: inherit;
  background: var(--kiosk-ember);
  animation: checkout-progress 1.3s var(--ease-spring-soft) infinite alternate;
}

@keyframes checkout-progress {
  from {
    transform: translateX(-20%);
  }
  to {
    transform: translateX(120%);
  }
}

@keyframes processing-pulse {
  0%,
  100% {
    opacity: 0.4;
    transform: scale(1);
  }
  50% {
    opacity: 0.1;
    transform: scale(1.1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .checkout-processing-step__mark::before,
  .checkout-processing-step__bar span {
    animation: none;
  }
}
</style>

<style>
html.layout-stack .checkout-processing-step h2,
html.viewport-phone .checkout-processing-step h2,
html.viewport-compact .checkout-processing-step h2 {
  font-size: 2.8rem;
}
</style>
