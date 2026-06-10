<script setup lang="ts">
import { useI18n } from '#imports'

defineProps<{
  orderNumber: string
  detail: string
}>()

const emit = defineEmits<{
  done: []
}>()

const { t } = useI18n()
</script>

<template>
  <section class="checkout-success-step" role="status" aria-live="polite">
    <div class="checkout-success-step__icon animate-scale-in animate-success-glow">
      <KioskIcon name="check_circle" size="xl" tone="success" :filled="true" />
    </div>
    <h2>{{ t('checkout.success') }}</h2>
    <p>{{ t('checkout.orderNumber', { number: orderNumber }) }}</p>
    <span>{{ detail }}</span>
    <KioskButton variant="primary" size="xlarge" icon="check_circle" @click="emit('done')">
      {{ t('checkout.done') }}
    </KioskButton>
  </section>
</template>

<style scoped>
.checkout-success-step {
  position: relative;
  display: flex;
  width: min(620px, 100%);
  min-height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin: 0 auto;
  overflow: visible;
  text-align: center;
}

.checkout-success-step::before {
  content: '';
  position: absolute;
  inset: -50px;
  background:
    radial-gradient(circle at 20% 30%, rgba(255, 242, 117, 0.4) 2px, transparent 2px),
    radial-gradient(circle at 80% 20%, rgba(255, 140, 66, 0.4) 3px, transparent 3px),
    radial-gradient(circle at 40% 80%, rgba(86, 163, 166, 0.4) 2px, transparent 2px),
    radial-gradient(circle at 70% 70%, rgba(255, 242, 117, 0.4) 2px, transparent 2px),
    radial-gradient(circle at 10% 60%, rgba(255, 140, 66, 0.4) 3px, transparent 3px);
  animation: confetti-fade 2s var(--ease-spring) forwards;
  pointer-events: none;
}

.checkout-success-step__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 132px;
  height: 132px;
  border-radius: 999px;
  background: rgba(45, 159, 99, 0.13);
}

.checkout-success-step h2 {
  margin: 4px 0 0;
  color: var(--kiosk-success);
  font-family: var(--kiosk-display-font);
  font-size: 4.2rem;
  font-weight: 900;
  line-height: 0.88;
  text-transform: uppercase;
  text-wrap: balance;
}

.checkout-success-step p {
  margin: 0;
  color: var(--kiosk-text);
  font-size: 1.6rem;
  font-weight: 1000;
}

.checkout-success-step > span {
  color: var(--kiosk-text-muted);
  font-weight: 900;
}

@keyframes confetti-fade {
  0% {
    opacity: 1;
    transform: scale(0.8);
  }
  100% {
    opacity: 0;
    transform: scale(1.2);
  }
}

@media (prefers-reduced-motion: reduce) {
  .checkout-success-step::before {
    animation: none;
    opacity: 0;
  }
}
</style>

<style>
html.layout-stack .checkout-success-step h2,
html.viewport-phone .checkout-success-step h2,
html.viewport-compact .checkout-success-step h2 {
  font-size: 2.8rem;
}
</style>
