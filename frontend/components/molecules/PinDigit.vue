<script setup lang="ts">
withDefaults(defineProps<{
  filled?: boolean
  error?: boolean
  success?: boolean
}>(), {
  filled: false,
  error: false,
  success: false,
})
</script>

<template>
  <div class="pin-digit-wrapper">
    <div
      :class="[
        'pin-digit',
        { filled, error, success },
      ]"
    >
      <div v-if="filled" class="pin-dot" />
    </div>
  </div>
</template>

<style scoped>
.pin-digit-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
}

.pin-digit {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2px solid var(--kiosk-border);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: border-color var(--duration-fast) var(--ease-spring), background-color var(--duration-fast) var(--ease-spring);
}

.pin-digit.filled {
  border-color: var(--kiosk-primary);
  background: var(--kiosk-primary);
}

.pin-digit.error {
  border-color: var(--kiosk-danger);
  animation: shake 0.5s ease-in-out;
  background: transparent;
}

.pin-digit.error.filled {
  background: var(--kiosk-danger);
}

.pin-digit.success {
  border-color: var(--kiosk-success);
  background: var(--kiosk-success);
}

.pin-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--kiosk-surface-strong);
  animation: fill-dot 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55);
}
</style>
