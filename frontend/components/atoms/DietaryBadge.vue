<template>
  <span
    class="dietary-badge"
    :class="[
      { 'dietary-badge--small': small },
      `dietary-badge--${label?.color || 'primary'}`,
    ]"
  >
    <KioskIcon
      v-if="showIcon && label"
      :name="label.icon"
      :size="small ? 'xs' : 'sm'"
      class="dietary-badge__icon"
      :tone="(label.tone as any) || 'primary'"
      :filled="true"
    />
    <span class="dietary-badge__label">{{ labelText }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { DIETARY_LABELS } from '~/constants/dietary'
import { useI18n } from '#imports'

const props = withDefaults(defineProps<{
  type: string
  showIcon?: boolean
  small?: boolean
}>(), {
  showIcon: true,
  small: false,
})

const label = computed(() => DIETARY_LABELS[props.type])
const { t } = useI18n()

const labelText = computed(() => {
  if (!label.value) return props.type
  return t(label.value.labelKey)
})
</script>

<style scoped>
.dietary-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 34px;
  padding: 8px 14px;
  border: 1px solid transparent;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.dietary-badge--small {
  min-height: 26px;
  padding: 5px 10px;
  font-size: 0.64rem;
}

.dietary-badge__icon {
  flex-shrink: 0;
}

.dietary-badge__label {
  line-height: 1.1;
}

.dietary-badge--success {
  background: rgba(45, 159, 99, 0.1);
  border-color: rgba(45, 159, 99, 0.22);
  color: var(--kiosk-success);
}

.dietary-badge--warning {
  background: rgba(211, 138, 27, 0.12);
  border-color: rgba(211, 138, 27, 0.24);
  color: var(--kiosk-warning);
}

.dietary-badge--primary {
  background: rgba(20, 110, 104, 0.1);
  border-color: rgba(20, 110, 104, 0.22);
  color: var(--kiosk-primary);
}

.dietary-badge--info {
  background: rgba(96, 115, 124, 0.12);
  border-color: rgba(96, 115, 124, 0.24);
  color: var(--kiosk-steel);
}

.dietary-badge--danger {
  background: rgba(216, 85, 64, 0.12);
  border-color: rgba(216, 85, 64, 0.24);
  color: var(--kiosk-danger);
}
</style>
