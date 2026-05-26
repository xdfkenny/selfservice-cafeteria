<template>
  <el-input-number
    v-model="internalValue"
    class="quantity-stepper"
    :min="min"
    :max="max"
    :disabled="disabled"
    :controls-position="'right'"
    size="large"
    @change="onChange"
  />
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

const props = withDefaults(defineProps<{
  modelValue: number
  min?: number
  max?: number
  disabled?: boolean
}>(), {
  min: 1,
  max: 99,
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

const internalValue = ref(props.modelValue)

watch(() => props.modelValue, (val: number) => {
  internalValue.value = val
})

function onChange(val: number | undefined) {
  if (val !== undefined) {
    internalValue.value = val
    emit('update:modelValue', val)
  }
}
</script>

<style scoped>
.quantity-stepper {
  width: 120px;
}

.quantity-stepper :deep(.el-input-number__increase),
.quantity-stepper :deep(.el-input-number__decrease) {
  width: 40px;
  font-size: 1.4rem;
}

.quantity-stepper :deep(.el-input__inner) {
  font-family: var(--kiosk-display-font);
  font-weight: 700;
  font-size: 1.1rem;
  height: 56px;
}
</style>
