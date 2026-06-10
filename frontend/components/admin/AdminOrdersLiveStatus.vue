<template>
  <div
    class="orders-live"
    :class="{
      'orders-live--syncing': syncing,
      'orders-live--error': hasError,
    }"
    role="status"
    aria-live="polite"
  >
    <span class="orders-live__dot" />
    <div class="orders-live__copy">
      <strong>{{ label }}</strong>
      <span>{{ detail }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  label: string
  detail: string
  syncing?: boolean
  hasError?: boolean
}>()
</script>

<style scoped>
.orders-live {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  padding: 8px 12px;
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 999px;
  background: rgba(255, 251, 244, 0.92);
  color: var(--kiosk-text-muted);
}

.orders-live__dot {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  background: var(--kiosk-success);
  box-shadow: 0 0 0 6px rgba(45, 159, 99, 0.12);
}

.orders-live--syncing .orders-live__dot {
  background: var(--kiosk-warning);
  box-shadow: 0 0 0 6px rgba(255, 188, 13, 0.16);
}

.orders-live--error .orders-live__dot {
  background: var(--kiosk-danger);
  box-shadow: 0 0 0 6px rgba(213, 0, 0, 0.12);
}

.orders-live__copy {
  display: grid;
  gap: 1px;
}

.orders-live__copy strong,
.orders-live__copy span {
  display: block;
  white-space: nowrap;
}

.orders-live__copy strong {
  color: var(--kiosk-text);
  font-size: 0.78rem;
  font-weight: 900;
}

.orders-live__copy span {
  color: var(--kiosk-text-muted);
  font-size: 0.68rem;
  font-weight: 750;
}
</style>

<style>
html.layout-stack .orders-live,
html.viewport-phone .orders-live,
html.viewport-compact .orders-live {
  justify-content: flex-start;
  border-radius: 18px;
}

html.layout-stack .orders-live__copy strong,
html.layout-stack .orders-live__copy span,
html.viewport-phone .orders-live__copy strong,
html.viewport-phone .orders-live__copy span,
html.viewport-compact .orders-live__copy strong,
html.viewport-compact .orders-live__copy span {
  white-space: normal;
}
</style>
