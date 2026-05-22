<template>
  <div class="kiosk-input" :class="{ 'kiosk-input--disabled': disabled }">
    <el-input
      ref="inputRef"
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
import { ref, computed } from 'vue'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import type { Component } from 'vue'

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
  min-height: 64px;
  padding: 0 20px;
  border-radius: 14px;
  box-shadow: 0 0 0 1px var(--el-border-color) inset;
  transition: box-shadow 0.2s ease;
}

.kiosk-input :deep(.el-input--large .el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 2px var(--el-color-primary) inset;
}

.kiosk-input :deep(.el-input--large .el-input__inner) {
  height: 64px;
  font-size: 20px;
  color: var(--el-text-color-primary);
}

.kiosk-input :deep(.el-input--large .el-input__inner::placeholder) {
  color: var(--el-text-color-placeholder);
  font-size: 18px;
}

.kiosk-input :deep(.el-input__clear) {
  font-size: 22px;
  color: var(--el-text-color-secondary);
  min-width: 32px;
  min-height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.kiosk-input :deep(.el-input__clear:hover) {
  color: var(--el-color-primary);
}

.kiosk-input__icon {
  font-size: 24px;
  color: var(--el-text-color-secondary);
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
