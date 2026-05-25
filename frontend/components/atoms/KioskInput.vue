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
        <el-icon class="kiosk-input__icon kiosk-input__prefix-icon">
          <component :is="prefixIconComponent" />
        </el-icon>
      </template>
      <template v-if="suffixIcon" #suffix>
        <el-icon class="kiosk-input__icon kiosk-input__suffix-icon">
          <component :is="suffixIconComponent" />
        </el-icon>
      </template>
    </el-input>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, useAttrs } from 'vue'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import type { Component } from 'vue'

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

const prefixIconComponent = computed<Component | null>(() => {
  if (!props.prefixIcon) return null
  const icons = ElementPlusIconsVue as Record<string, Component>
  return icons[props.prefixIcon] || null
})

const suffixIconComponent = computed<Component | null>(() => {
  if (!props.suffixIcon) return null
  const icons = ElementPlusIconsVue as Record<string, Component>
  return icons[props.suffixIcon] || null
})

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
  min-height: 60px;
  padding: 0 18px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.96);
  box-shadow:
    0 0 0 1px rgba(216, 226, 238, 0.95) inset,
    0 10px 28px rgba(15, 23, 42, 0.04);
  transition: box-shadow 0.2s ease, border-color 0.2s ease, background 0.2s ease;
}

.kiosk-input :deep(.el-input--large .el-input__wrapper.is-focus) {
  box-shadow:
    0 0 0 2px rgba(22, 119, 255, 0.9) inset,
    0 12px 28px rgba(15, 23, 42, 0.06);
}

.kiosk-input :deep(.el-input--large .el-input__inner) {
  height: 60px;
  font-size: 19px;
  color: var(--kiosk-text);
}

.kiosk-input :deep(.el-input--large .el-input__inner::placeholder) {
  color: var(--el-text-color-placeholder);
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
  font-size: 24px;
  color: var(--kiosk-text-muted);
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
