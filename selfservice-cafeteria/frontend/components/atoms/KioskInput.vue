<template>
  <el-input
    v-model="modelValue"
    size="large"
    clearable
    :placeholder="placeholder"
    :prefix-icon="prefixIcon ? Search : undefined"
    :suffix-icon="suffixIcon ? CircleClose : undefined"
    class="kiosk-input"
    :class="customClass"
    :type="type"
    :maxlength="maxlength"
    :show-password="type === 'password'"
    @input="handleInput"
    @change="handleChange"
    @focus="handleFocus"
    @blur="handleBlur"
  >
    <template v-if="$slots.prefix" #prefix>
      <slot name="prefix" />
    </template>
    <template v-if="$slots.suffix" #suffix>
      <slot name="suffix" />
    </template>
    <template v-if="$slots.prepend" #prepend>
      <slot name="prepend" />
    </template>
    <template v-if="$slots.append" #append>
      <slot name="append" />
    </template>
  </el-input>
</template>

<script setup lang="ts">
import { Search, CircleClose } from '@element-plus/icons-vue'

interface Props {
  modelValue: string
  placeholder?: string
  prefixIcon?: boolean
  suffixIcon?: boolean
  customClass?: string
  type?: string
  maxlength?: number | string
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '',
  prefixIcon: false,
  suffixIcon: false,
  customClass: '',
  type: 'text',
  maxlength: undefined
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  input: [value: string]
  change: [value: string]
  focus: [event: FocusEvent]
  blur: [event: FocusEvent]
}>()

const modelValue = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

function handleInput(value: string) {
  emit('input', value)
}

function handleChange(value: string) {
  emit('change', value)
}

function handleFocus(event: FocusEvent) {
  emit('focus', event)
}

function handleBlur(event: FocusEvent) {
  emit('blur', event)
}
</script>

<style scoped>
.kiosk-input :deep(.el-input__wrapper) {
  min-height: 56px;
  font-size: 1.125rem;
}

.kiosk-input :deep(.el-input__inner) {
  font-size: 1.125rem;
}
</style>
