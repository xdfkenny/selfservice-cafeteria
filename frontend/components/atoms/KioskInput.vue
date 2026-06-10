<template>
  <div class="kiosk-input" :class="{ 'kiosk-input--disabled': disabled }">
    <el-input
      ref="inputRef"
      v-bind="attrs"
      :model-value="modelValue"
      :type="type"
      :placeholder="placeholder"
      :clearable="clearable"
      :disabled="disabled"
      :maxlength="maxlength"
      size="large"
      @update:model-value="handleUpdate"
      @clear="emit('clear')"
      @focus="emit('focus', $event)"
      @blur="emit('blur', $event)"
    >
      <template v-if="prefixIcon" #prefix>
        <KioskIcon class="kiosk-input__icon kiosk-input__prefix-icon" :name="prefixIcon" tone="muted" />
      </template>
      <template v-if="suffixIcon" #suffix>
        <KioskIcon class="kiosk-input__icon kiosk-input__suffix-icon" :name="suffixIcon" tone="muted" />
      </template>
    </el-input>
  </div>
</template>

<script setup lang="ts">
import { ref, useAttrs } from 'vue'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(defineProps<{
  type?: string
  placeholder?: string
  modelValue?: string | number
  clearable?: boolean
  prefixIcon?: string
  suffixIcon?: string
  disabled?: boolean
  maxlength?: number
}>(), {
  type: 'text',
  placeholder: '',
  clearable: true,
  disabled: false,
})

const attrs = useAttrs()

const emit = defineEmits<{
  'update:modelValue': [value: string | number]
  clear: []
  focus: [event: FocusEvent]
  blur: [event: FocusEvent]
}>()

const inputRef = ref<InstanceType<typeof import('element-plus')['ElInput']>>()

function handleUpdate(value: string | number) {
  emit('update:modelValue', value)
}

defineExpose({
  focus: () => inputRef.value?.focus(),
  blur: () => inputRef.value?.blur(),
  clear: () => inputRef.value?.clear(),
})
</script>

<style scoped>
.kiosk-input {
  width: 100%;
}

.kiosk-input :deep(.el-input--large .el-input__wrapper) {
  min-height: 64px;
  padding: 0 18px;
  border-radius: 20px;
  background: rgba(255, 250, 244, 0.96);
  box-shadow:
    0 0 0 1px rgba(209, 197, 180, 0.95) inset,
    0 16px 30px rgba(24, 23, 19, 0.06);
  transition: box-shadow var(--duration-fast) var(--ease-spring), border-color var(--duration-fast) var(--ease-spring), background var(--duration-fast) var(--ease-spring);
}

.kiosk-input :deep(.el-input--large .el-input__wrapper.is-focus) {
  box-shadow:
    0 0 0 2px rgba(183, 255, 69, 0.92) inset,
    0 16px 30px rgba(20, 110, 104, 0.14);
}

.kiosk-input :deep(.el-input--large .el-input__inner) {
  height: 64px;
  font-size: 19px;
  font-weight: 700;
  color: var(--kiosk-text);
}

.kiosk-input :deep(.el-input--large .el-input__inner::placeholder) {
  color: var(--kiosk-text-subtle);
  font-size: 17px;
}

.kiosk-input :deep(.el-input__clear) {
  font-size: 22px;
  color: var(--kiosk-text-muted);
  min-width: 32px;
  min-height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.kiosk-input :deep(.el-input__clear:hover) {
  color: var(--kiosk-primary);
}

.kiosk-input__icon {
  flex-shrink: 0;
}

.kiosk-input__prefix-icon {
  margin-right: 8px;
}

.kiosk-input__suffix-icon {
  margin-left: 8px;
}

.kiosk-input--disabled :deep(.el-input--large .el-input__wrapper) {
  background: var(--el-disabled-bg-color);
  cursor: not-allowed;
}

.kiosk-input--disabled :deep(.el-input__inner) {
  cursor: not-allowed;
  color: var(--el-text-color-placeholder);
}
</style>
