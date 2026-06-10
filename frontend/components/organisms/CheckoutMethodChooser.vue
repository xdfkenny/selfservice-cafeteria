<template>
  <section class="checkout-method-chooser">
    <div class="checkout-method-chooser__heading">
      <span>{{ t('auth.choose.title') }}</span>
      <h2>{{ t('auth.choose.heading') }}</h2>
      <p>{{ t('auth.choose.subtitle') }}</p>
    </div>

    <div class="checkout-method-chooser__grid stagger-children">
      <button type="button" class="checkout-method-card kiosk-payment-card" @click="emit('face')">
        <span class="checkout-method-card__icon">
          <KioskIcon name="face" size="xl" tone="primary" :filled="true" />
        </span>
        <strong>{{ t('auth.choose.faceLabel') }}</strong>
        <span>{{ t('auth.choose.faceDesc') }}</span>
      </button>
      <button type="button" class="checkout-method-card kiosk-payment-card" @click="emit('manual')">
        <span class="checkout-method-card__icon">
          <KioskIcon name="badge" size="xl" tone="steel" :filled="true" />
        </span>
        <strong>{{ t('auth.choose.manualLabel') }}</strong>
        <span>{{ t('auth.choose.manualDesc') }}</span>
      </button>
      <button type="button" class="checkout-method-card kiosk-payment-card" @click="emit('card')">
        <span class="checkout-method-card__icon">
          <KioskIcon name="credit_card" size="xl" tone="primary" :filled="true" />
        </span>
        <strong>{{ t('payment.card') }}</strong>
        <span>{{ t('payment.cardTerminalDesc') }}</span>
      </button>
    </div>

    <KioskButton variant="secondary" size="large" icon="arrow_back" @click="emit('back')">
      {{ t('common.back') }}
    </KioskButton>
  </section>
</template>

<script setup lang="ts">
import { useI18n } from '#imports'

const emit = defineEmits<{
  face: []
  manual: []
  card: []
  back: []
}>()

const { t } = useI18n()
</script>

<style scoped>
.checkout-method-chooser {
  display: flex;
  min-height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 26px;
  text-align: center;
}

.checkout-method-chooser__heading {
  max-width: 760px;
}

.checkout-method-chooser__heading span {
  display: block;
  color: var(--kiosk-ember-strong);
  font-size: 0.78rem;
  font-weight: 1000;
  line-height: 1.1;
  text-transform: uppercase;
}

.checkout-method-chooser__heading h2 {
  margin: 4px 0 0;
  color: var(--kiosk-text);
  font-family: var(--kiosk-display-font);
  font-size: 4.2rem;
  font-weight: 900;
  line-height: 0.88;
  text-transform: uppercase;
  text-wrap: balance;
}

.checkout-method-chooser__heading p {
  margin: 10px 0 0;
  color: var(--kiosk-text-muted);
  font-size: 1.05rem;
  font-weight: 800;
  line-height: 1.35;
}

.checkout-method-chooser__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(190px, 1fr));
  gap: 16px;
  width: min(980px, 100%);
}

.checkout-method-card {
  display: flex;
  min-height: 240px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 28px;
  color: var(--kiosk-text);
  cursor: pointer;
  transition: transform 0.2s var(--ease-spring), border-color 0.2s var(--ease-spring), box-shadow 0.2s var(--ease-spring);
}

.checkout-method-card:hover {
  transform: translateY(-3px);
  border-color: rgba(255, 140, 66, 0.42);
}

.checkout-method-card__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 84px;
  height: 84px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.76);
}

.checkout-method-card strong {
  font-size: 1.42rem;
  font-weight: 1000;
  line-height: 1.1;
}

.checkout-method-card span:last-child {
  color: var(--kiosk-text-muted);
  font-size: 0.92rem;
  font-weight: 800;
  line-height: 1.35;
}
</style>

<style>
html.layout-stack .checkout-method-chooser__grid,
html.viewport-phone .checkout-method-chooser__grid,
html.viewport-compact .checkout-method-chooser__grid {
  grid-template-columns: 1fr;
}

html.layout-stack .checkout-method-chooser__heading h2,
html.viewport-phone .checkout-method-chooser__heading h2,
html.viewport-compact .checkout-method-chooser__heading h2 {
  font-size: 2.8rem;
}
</style>
