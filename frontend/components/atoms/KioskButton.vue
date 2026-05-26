<template>
  <div
    class="kiosk-btn-wrapper"
    :class="[
      `kiosk-btn-wrapper--${size}`,
      { 'kiosk-btn-wrapper--block': block },
    ]"
  >
    <el-button
      v-bind="attrs"
      :type="buttonType"
      :size="elSize"
      :round="round"
      :disabled="disabled || loading"
      :loading="loading"
      :class="[
        'kiosk-btn',
        `kiosk-btn--${variant}`,
        `kiosk-btn--${size}`,
        {
          'kiosk-btn--icon-only': iconOnly,
          'kiosk-btn--ripple': ripple && !disabled,
        },
      ]"
      @click="handleClick"
    >
      <template #loading>
        <KioskIcon
          name="autorenew"
          :size="spinnerSize"
          class="kiosk-btn__loading-icon"
          :filled="true"
          tone="default"
          color="currentColor"
        />
      </template>

      <span v-if="icon && !loading && iconPosition === 'leading'" class="kiosk-btn__icon">
        <KioskIcon
          :name="icon"
          :size="resolvedIconSize"
          :tone="resolvedIconTone"
          :filled="iconFilled"
          :weight="iconWeight"
          color="currentColor"
        />
      </span>

      <span v-if="!iconOnly" class="kiosk-btn__label"><slot /></span>

      <span v-if="icon && !loading && iconPosition === 'trailing'" class="kiosk-btn__icon kiosk-btn__icon--trailing">
        <KioskIcon
          :name="icon"
          :size="resolvedIconSize"
          :tone="resolvedIconTone"
          :filled="iconFilled"
          :weight="iconWeight"
          color="currentColor"
        />
      </span>
    </el-button>
  </div>
</template>

<script setup lang="ts">
import { computed, useAttrs } from 'vue'
import type { KioskTone } from '~/constants/kioskPresentation'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(defineProps<{
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  size?: 'small' | 'large' | 'xlarge'
  round?: boolean
  disabled?: boolean
  loading?: boolean
  ripple?: boolean
  icon?: string
  iconPosition?: 'leading' | 'trailing'
  iconFilled?: boolean
  iconTone?: KioskTone
  iconWeight?: number
  block?: boolean
  iconOnly?: boolean
}>(), {
  variant: 'primary',
  size: 'large',
  round: true,
  disabled: false,
  loading: false,
  ripple: true,
  iconPosition: 'leading',
  iconFilled: false,
  iconTone: 'default',
  iconWeight: 600,
  block: false,
  iconOnly: false,
})

const attrs = useAttrs()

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
const spinnerSize = computed(() => props.size === 'small' ? 'sm' : props.size === 'xlarge' ? 'lg' : 'md')
const resolvedIconSize = computed(() => props.size === 'small' ? 'sm' : props.size === 'xlarge' ? 'lg' : 'md')
const resolvedIconTone = computed<KioskTone>(() => props.iconTone || 'default')

function handleClick(event: MouseEvent) {
  if (!props.disabled && !props.loading) {
    emit('click', event)
  }
}
</script>

<style scoped>
.kiosk-btn-wrapper {
  display: inline-flex;
}

.kiosk-btn-wrapper--block {
  display: flex;
  width: 100%;
}

.kiosk-btn-wrapper--block .kiosk-btn {
  width: 100%;
}

.kiosk-btn {
  position: relative;
  overflow: hidden;
  border-width: 1px;
  font-family: var(--kiosk-ui-font);
  font-weight: 900;
  letter-spacing: 0.01em;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
}

.kiosk-btn :deep(.el-button__text) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
}

.kiosk-btn__label,
.kiosk-btn__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.kiosk-btn__icon {
  flex-shrink: 0;
}

.kiosk-btn__icon--trailing {
  margin-left: 2px;
}

.kiosk-btn__loading-icon {
  animation: kiosk-spin 0.9s linear infinite;
}

.kiosk-btn--small :deep(.el-button) {
  min-height: 50px;
  min-width: 50px;
  padding: 12px 18px;
  font-size: 0.92rem;
  border-radius: 18px;
}

.kiosk-btn--large :deep(.el-button) {
  min-height: 62px;
  min-width: 62px;
  padding: 16px 26px;
  font-size: 1rem;
  border-radius: 22px;
}

.kiosk-btn--xlarge :deep(.el-button) {
  min-height: 76px;
  min-width: 76px;
  padding: 20px 34px;
  font-size: 1.18rem;
  border-radius: 26px;
}

.kiosk-btn--primary :deep(.el-button) {
  border-color: transparent;
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--kiosk-panel) 94%, white) 0%, var(--kiosk-panel-deep) 100%);
  color: #fff8ef;
  box-shadow: 0 18px 34px rgba(20, 110, 104, 0.22);
}

.kiosk-btn--primary :deep(.el-button:hover) {
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--kiosk-panel) 88%, white) 0%, color-mix(in srgb, var(--kiosk-panel-deep) 92%, white) 100%);
}

.kiosk-btn--secondary :deep(.el-button) {
  border-color: rgba(209, 197, 180, 0.92);
  background:
    linear-gradient(180deg, rgba(255, 251, 244, 0.98) 0%, rgba(243, 235, 224, 0.92) 100%);
  color: var(--kiosk-text);
  box-shadow: var(--kiosk-shadow-soft);
}

.kiosk-btn--secondary :deep(.el-button:hover) {
  border-color: rgba(20, 110, 104, 0.28);
  background: #fffdf8;
}

.kiosk-btn--danger :deep(.el-button) {
  border-color: rgba(216, 85, 64, 0.18);
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--kiosk-danger) 94%, white) 0%, color-mix(in srgb, var(--kiosk-danger) 72%, #8a2114) 100%);
  color: #fff7f5;
  box-shadow: 0 18px 34px rgba(216, 85, 64, 0.22);
}

.kiosk-btn--ghost :deep(.el-button) {
  border-color: rgba(209, 197, 180, 0.9);
  background: rgba(255, 250, 244, 0.5);
  color: var(--kiosk-text-muted);
  box-shadow: none;
}

.kiosk-btn--ghost :deep(.el-button:hover) {
  border-color: rgba(20, 110, 104, 0.24);
  color: var(--kiosk-primary-strong);
  background: rgba(255, 251, 244, 0.92);
}

.kiosk-btn--icon-only :deep(.el-button) {
  padding-inline: 0;
  width: 56px;
}

.kiosk-btn--icon-only.kiosk-btn--xlarge :deep(.el-button) {
  width: 76px;
}

.kiosk-btn--icon-only.kiosk-btn--small :deep(.el-button) {
  width: 50px;
}

.kiosk-btn--ripple::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.24);
  transform: translate(-50%, -50%);
  transition: width 0.35s ease, height 0.35s ease, opacity 0.35s ease;
  pointer-events: none;
  opacity: 0;
}

.kiosk-btn--ripple:active::after {
  width: 240%;
  height: 240%;
  opacity: 1;
  transition: width 0s, height 0s, opacity 0s;
}

.kiosk-btn :deep(.el-button.is-disabled) {
  opacity: 0.56;
  box-shadow: none;
}

@keyframes kiosk-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
</style>
