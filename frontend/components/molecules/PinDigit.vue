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
  border: 2px solid #cbd5e0;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}

.pin-digit.filled {
  border-color: #1a365d;
  background: #1a365d;
}

.pin-digit.error {
  border-color: #e53e3e;
  animation: shake 0.5s ease-in-out;
  background: transparent;
}

.pin-digit.error.filled {
  background: #e53e3e;
}

.pin-digit.success {
  border-color: #48bb78;
  background: #48bb78;
}

.pin-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #fff;
  animation: fill-dot 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55);
}
</style>
