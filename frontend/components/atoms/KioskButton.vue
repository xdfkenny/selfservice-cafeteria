<template>
  <div
    class="kiosk-btn-wrapper"
    :class="[`kiosk-btn--${size}`, { 'kiosk-btn--block': block }]"
  >
    <el-button
      :type="buttonType"
      :size="elSize"
      :round="round"
      :disabled="disabled || loading"
      :loading="loading"
      :icon="iconComponent"
      :class="[
        'kiosk-btn',
        `kiosk-btn--${variant}`,
        { 'kiosk-btn--ripple': ripple && !disabled },
      ]"
      @click="handleClick"
    >
      <template v-if="loading && icon" #loading>
        <el-icon class="kiosk-btn__loading-icon" :size="spinnerSize">
          <Loading />
        </el-icon>
      </template>
      <slot />
    </el-button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import type { Component } from 'vue'

const props = withDefaults(defineProps<{
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  size?: 'large' | 'xlarge'
  round?: boolean
  disabled?: boolean
  loading?: boolean
  ripple?: boolean
  icon?: string
  block?: boolean
}>(), {
  variant: 'primary',
  size: 'large',
  round: true,
  disabled: false,
  loading: false,
  ripple: true,
  block: false,
})

const emit = defineEmits<{
  click: [event: MouseEvent]
}>()

const buttonTypeMap: Record<string, string> = {
  primary: 'primary',
  secondary: 'default',
  danger: 'danger',
  ghost: 'default',
}

const buttonType = computed(() => buttonTypeMap[props.variant] || 'primary')

const elSize = computed(() => 'large')

const spinnerSize = computed(() => props.size === 'xlarge' ? '28' : '24')

function handleClick(event: MouseEvent) {
  if (!props.disabled && !props.loading) {
    emit('click', event)
  }
}

const iconComponent = computed<Component | undefined>(() => {
  if (!props.icon) return undefined
  const icons = ElementPlusIconsVue as Record<string, Component>
  return icons[props.icon] || undefined
})
</script>

<style scoped>
.kiosk-btn-wrapper {
  display: inline-flex;
}

.kiosk-btn-wrapper.kiosk-btn--block {
  display: flex;
  width: 100%;
}

.kiosk-btn-wrapper.kiosk-btn--block .kiosk-btn {
  width: 100%;
}

.kiosk-btn {
  min-width: 64px;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: 0.01em;
  position: relative;
  overflow: hidden;
  touch-action: manipulation;
}

.kiosk-btn.kiosk-btn--ghost {
  background: transparent;
  border: 2px solid var(--el-border-color);
  color: var(--el-text-color-primary);
}

.kiosk-btn.kiosk-btn--ghost:hover {
  background: var(--el-fill-color-light);
  border-color: var(--el-color-primary);
  color: var(--el-color-primary);
}

.kiosk-btn.kiosk-btn--ripple::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  background: rgba(255, 255, 255, 0.3);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  transition: width 0.4s ease-out, height 0.4s ease-out, opacity 0.4s ease-out;
  pointer-events: none;
  opacity: 0;
}

.kiosk-btn.kiosk-btn--ripple:active::after {
  width: 300%;
  height: 300%;
  opacity: 1;
  transition: width 0s, height 0s, opacity 0s;
}

.kiosk-btn.kiosk-btn--ripple:not(:active)::after {
  transition: opacity 0.6s ease-out;
  opacity: 0;
}

.kiosk-btn__loading-icon {
  animation: kiosk-spin 1s linear infinite;
}

@keyframes kiosk-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.kiosk-btn--xlarge {
  display: flex;
}

.kiosk-btn--xlarge :deep(.el-button) {
  min-height: 72px;
  min-width: 72px;
  padding: 20px 40px;
  font-size: 24px;
  border-radius: 16px;
}

.kiosk-btn--xlarge :deep(.el-button.is-round) {
  border-radius: 40px;
}

.kiosk-btn--xlarge :deep(.el-button--large) {
  --el-component-size-large: 72px;
}

.kiosk-btn--ripple :deep(.el-button) {
  position: relative;
  overflow: hidden;
}
</style>
