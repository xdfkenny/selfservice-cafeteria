<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  label: string
  value: number
  unit?: string
  max?: number
  color?: string
}>(), {
  unit: 'g',
  max: 100,
  color: 'var(--kiosk-success)',
})

const percentage = computed(() => Math.min((props.value / props.max) * 100, 100))

const progressColor = computed(() => {
  const ratio = props.value / props.max
  if (ratio > 0.9) return 'var(--kiosk-danger)'
  if (ratio > 0.7) return 'var(--kiosk-warning)'
  return props.color
})
</script>

<template>
  <div class="nutritional-row">
    <div class="nutrition-label">{{ label }}</div>
    <div class="nutrition-value">{{ value }} {{ unit }}</div>
    <el-progress
      :percentage="Math.round(percentage)"
      :stroke-width="10"
      :color="progressColor"
      :show-text="false"
      class="nutrition-bar"
    />
  </div>
</template>

<style scoped>
.nutritional-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 4px 0;
}

.nutrition-label {
  font-size: 0.85rem;
  font-weight: 800;
  color: var(--kiosk-text-muted);
  min-width: 60px;
}

.nutrition-value {
  font-size: 0.85rem;
  font-weight: 900;
  color: var(--kiosk-text);
  min-width: 50px;
  text-align: right;
}

.nutrition-bar {
  flex: 1;
  min-width: 0;
}
</style>
