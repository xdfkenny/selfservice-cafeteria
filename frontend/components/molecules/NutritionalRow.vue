<script setup lang="ts">
const props = withDefaults(defineProps<{
  label: string
  value: number
  unit?: string
  max?: number
  color?: string
}>(), {
  unit: 'g',
  max: 100,
  color: '#48bb78',
})

import { computed } from 'vue'

const percentage = computed(() => Math.min((props.value / props.max) * 100, 100))

const progressColor = computed(() => {
  const ratio = props.value / props.max
  if (ratio > 0.9) return '#e53e3e'
  if (ratio > 0.7) return '#ed8936'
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
  font-weight: 500;
  color: #4a5568;
  min-width: 60px;
}

.nutrition-value {
  font-size: 0.85rem;
  font-weight: 700;
  color: #2d3748;
  min-width: 50px;
  text-align: right;
}

.nutrition-bar {
  flex: 1;
  min-width: 0;
}
</style>
