<template>
  <div class="quantity-stepper inline-flex items-center gap-2">
    <el-button
      size="large"
      circle
      :disabled="modelValue <= min"
      class="min-h-[56px] min-w-[56px] text-xl font-bold"
      @click="decrement"
    >
      <el-icon><Minus /></el-icon>
    </el-button>

    <span class="w-16 text-center text-2xl font-bold tabular-nums select-none">
      {{ modelValue }}
    </span>

    <el-button
      size="large"
      circle
      :disabled="max !== undefined && modelValue >= max"
      class="min-h-[56px] min-w-[56px] text-xl font-bold"
      @click="increment"
    >
      <el-icon><Plus /></el-icon>
    </el-button>
  </div>
</template>

<script setup lang="ts">
import { Minus, Plus } from '@element-plus/icons-vue'

interface Props {
  modelValue: number
  min?: number
  max?: number
}

const props = withDefaults(defineProps<Props>(), {
  min: 1,
  max: undefined
})

const emit = defineEmits<{
  'update:modelValue': [value: number]
  change: [value: number]
}>()

function decrement() {
  const newValue = Math.max(props.min, props.modelValue - 1)
  if (newValue !== props.modelValue) {
    emit('update:modelValue', newValue)
    emit('change', newValue)
  }
}

function increment() {
  const newValue = props.max !== undefined
    ? Math.min(props.max, props.modelValue + 1)
    : props.modelValue + 1
  if (newValue !== props.modelValue) {
    emit('update:modelValue', newValue)
    emit('change', newValue)
  }
}
</script>
