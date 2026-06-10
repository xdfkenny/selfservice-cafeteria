<template>
  <span
    class="kiosk-icon material-symbols-rounded"
    :class="[`kiosk-icon--${tone}`]"
    :style="iconStyle"
    aria-hidden="true"
  >
    {{ name }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { KioskTone } from '~/constants/kioskPresentation'

const props = withDefaults(defineProps<{
  name: string
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number
  tone?: KioskTone
  color?: string
  filled?: boolean
  weight?: number
  grade?: number
  opticalSize?: number
}>(), {
  size: 'md',
  tone: 'default',
  filled: false,
  weight: 500,
  grade: 0,
})

const sizeMap: Record<string, number> = {
  xs: 14,
  sm: 18,
  md: 22,
  lg: 28,
  xl: 40,
}

const resolvedSize = computed(() => {
  if (typeof props.size === 'number') return props.size
  return sizeMap[props.size] || sizeMap.md
})

const resolvedOpticalSize = computed(() => {
  return props.opticalSize ?? Math.min(Math.max(resolvedSize.value, 20), 48)
})

const iconStyle = computed(() => {
  return {
    '--kiosk-icon-fill': String(props.filled ? 1 : 0),
    '--kiosk-icon-weight': String(props.weight),
    '--kiosk-icon-grade': String(props.grade),
    '--kiosk-icon-opsz': String(resolvedOpticalSize.value),
    '--kiosk-icon-size': `${resolvedSize.value}px`,
    color: props.color || undefined,
  }
})
</script>

<style scoped>
.kiosk-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: var(--kiosk-icon-size);
  height: var(--kiosk-icon-size);
  font-size: var(--kiosk-icon-size);
  line-height: 1;
  text-transform: none;
  letter-spacing: 0;
  font-variation-settings:
    'FILL' var(--kiosk-icon-fill),
    'wght' var(--kiosk-icon-weight),
    'GRAD' var(--kiosk-icon-grade),
    'opsz' var(--kiosk-icon-opsz);
  transition: color var(--duration-fast) var(--ease-spring), transform var(--duration-fast) var(--ease-spring);
}

.kiosk-icon--default { color: var(--kiosk-text); }
.kiosk-icon--muted { color: var(--kiosk-text-muted); }
.kiosk-icon--primary { color: var(--kiosk-primary); }
.kiosk-icon--accent { color: var(--kiosk-accent); }
.kiosk-icon--success { color: var(--kiosk-success); }
.kiosk-icon--warning { color: var(--kiosk-warning); }
.kiosk-icon--danger { color: var(--kiosk-danger); }
.kiosk-icon--lime { color: var(--kiosk-lime); }
.kiosk-icon--steel { color: var(--kiosk-steel); }
</style>
