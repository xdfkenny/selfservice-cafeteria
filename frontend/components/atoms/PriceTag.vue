<template>
  <span class="price-tag" :class="{ 'price-tag--animated': animated }">
    <span class="price-tag__currency">Bs.</span>
    <span
      class="price-tag__amount"
      :style="animatedStyle"
    >
      {{ formattedAmount }}
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const props = withDefaults(defineProps<{
  amount: number
  animated?: boolean
}>(), {
  animated: true,
})

const displayAmount = ref(props.amount)

watch(() => props.amount, (newVal: number) => {
  if (props.animated) {
    animateValue(newVal)
  } else {
    displayAmount.value = newVal
  }
}, { immediate: true })

function animateValue(target: number) {
  const start = displayAmount.value
  const duration = 400
  const startTime = performance.now()

  function step(currentTime: number) {
    const elapsed = currentTime - startTime
    const progress = Math.min(elapsed / duration, 1)
    const eased = 1 - Math.pow(1 - progress, 3)
    displayAmount.value = start + (target - start) * eased
    if (progress < 1) {
      requestAnimationFrame(step)
    }
  }

  requestAnimationFrame(step)
}

const formattedAmount = computed(() => {
  return displayAmount.value.toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
})

const animatedStyle = computed(() => {
  if (!props.animated) return {}
  return {
    transition: 'color 0.3s var(--ease-out-expo)',
  }
})
</script>

<style scoped>
.price-tag {
  display: inline-flex;
  align-items: baseline;
  gap: 2px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.price-tag__currency {
  font-size: 0.8em;
  font-weight: 600;
  color: var(--el-text-color-secondary, #718096);
  margin-right: 2px;
}

.price-tag__amount {
  font-weight: 700;
  color: var(--el-text-color-primary, #2d3748);
  letter-spacing: -0.01em;
}

.price-tag--animated .price-tag__amount {
  transition: color 0.3s var(--ease-out-expo);
}

.price-tag--animated .price-tag__amount:active {
  color: var(--el-color-primary, #1a365d);
}
</style>
