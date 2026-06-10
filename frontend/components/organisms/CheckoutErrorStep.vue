<script setup lang="ts">
import { useI18n } from '#imports'

defineProps<{
  message: string
}>()

const emit = defineEmits<{
  addMore: []
  retry: []
}>()

const { t } = useI18n()
</script>

<template>
  <section class="checkout-error-step" role="alert" aria-live="assertive">
    <div class="checkout-error-step__card kiosk-card">
      <KioskIcon name="warning" size="xl" tone="danger" :filled="true" />
      <h2>{{ t('common.error') }}</h2>
      <p>{{ message }}</p>
      <div class="checkout-error-step__actions">
        <KioskButton variant="secondary" size="large" icon="restaurant_menu" @click="emit('addMore')">
          {{ t('cart.addMore') }}
        </KioskButton>
        <KioskButton variant="primary" size="large" icon="replay" @click="emit('retry')">
          {{ t('common.retry') }}
        </KioskButton>
      </div>
    </div>
  </section>
</template>

<style scoped>
.checkout-error-step {
  display: flex;
  min-height: 100%;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.checkout-error-step__card {
  display: flex;
  width: min(620px, 100%);
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 32px;
}

.checkout-error-step h2 {
  margin: 4px 0 0;
  color: var(--kiosk-danger);
  font-family: var(--kiosk-display-font);
  font-size: 4.2rem;
  font-weight: 900;
  line-height: 0.88;
  text-transform: uppercase;
  text-wrap: balance;
}

.checkout-error-step p {
  margin: 0;
  color: var(--kiosk-text-muted);
  font-size: 1.05rem;
  font-weight: 800;
  line-height: 1.35;
}

.checkout-error-step__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}
</style>

<style>
html.layout-stack .checkout-error-step h2,
html.viewport-phone .checkout-error-step h2,
html.viewport-compact .checkout-error-step h2 {
  font-size: 2.8rem;
}
</style>
