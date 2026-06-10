<script setup lang="ts">
defineProps<{
  stages: Array<{
    key: string
    label: string
    icon: string
  }>
  activeStep: number
  ariaLabel: string
}>()
</script>

<template>
  <nav class="checkout-progress-rail" :aria-label="ariaLabel">
    <ol class="checkout-progress-rail__list">
      <li
        v-for="(stage, index) in stages"
        :key="stage.key"
        class="checkout-progress-rail__step"
        :class="{
          'is-active': index === activeStep,
          'is-done': index < activeStep,
        }"
        :aria-current="index === activeStep ? 'step' : undefined"
      >
        <span class="checkout-progress-rail__icon" aria-hidden="true">
          <KioskIcon :name="stage.icon" size="sm" color="currentColor" :filled="index <= activeStep" />
        </span>
        <span class="checkout-progress-rail__label">{{ stage.label }}</span>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.checkout-progress-rail {
  flex-shrink: 0;
  padding: 14px calc(var(--kiosk-safe-right) + 28px) 10px calc(var(--kiosk-safe-left) + 28px);
  background: rgba(247, 241, 231, 0.94);
}

.checkout-progress-rail__list {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.checkout-progress-rail__step {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 56px;
  min-width: 0;
  padding: 8px;
  border-radius: 999px;
  background: rgba(255, 253, 248, 0.82);
  color: var(--kiosk-text-muted);
  font-size: 0.82rem;
  font-weight: 1000;
  transition:
    background 0.2s var(--ease-spring),
    color 0.2s var(--ease-spring),
    box-shadow 0.2s var(--ease-spring);
}

.checkout-progress-rail__step.is-active,
.checkout-progress-rail__step.is-done {
  background: var(--kiosk-ember);
  color: #ffffff;
  box-shadow: 0 14px 26px rgba(255, 140, 66, 0.2);
}

.checkout-progress-rail__step.is-done {
  background: var(--kiosk-success);
}

.checkout-progress-rail__icon {
  display: inline-flex;
  flex-shrink: 0;
}

.checkout-progress-rail__label {
  min-width: 0;
  overflow-wrap: anywhere;
}

@media (prefers-reduced-motion: reduce) {
  .checkout-progress-rail__step {
    transition: none;
  }
}
</style>

<style>
html.layout-stack .checkout-progress-rail {
  padding-inline: calc(var(--kiosk-safe-left) + 14px) calc(var(--kiosk-safe-right) + 14px);
}

html.layout-stack .checkout-progress-rail__list {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

html.viewport-phone .checkout-progress-rail__step,
html.viewport-compact .checkout-progress-rail__step {
  min-height: 52px;
  font-size: 0.76rem;
}
</style>
