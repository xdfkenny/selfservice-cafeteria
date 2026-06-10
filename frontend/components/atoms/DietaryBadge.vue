<template>
  <el-tag
    v-bind="tagProps"
    class="dietary-badge"
    :class="{ 'dietary-badge--small': isSmall }"
  >
    <KioskIcon
      v-if="showIcon && label"
      :name="label.icon"
      :size="isSmall ? 'xs' : 'sm'"
      class="dietary-badge__icon"
      :tone="(label.tone as any) || 'primary'"
      :filled="true"
    />
    <span class="dietary-badge__label">{{ labelText }}</span>
  </el-tag>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { DIETARY_LABELS } from '~/constants/dietary'
import { useI18n } from '#imports'

type ElTagType = 'success' | 'info' | 'warning' | 'danger'
type DietaryBadgeSize = 'sm' | 'small' | 'default' | 'large'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(defineProps<{
  type: string
  showIcon?: boolean
  small?: boolean
  size?: DietaryBadgeSize
}>(), {
  showIcon: true,
  small: false,
})

const label = computed(() => DIETARY_LABELS[props.type])
const { t } = useI18n()

const isSmall = computed(() => props.small || props.size === 'sm' || props.size === 'small')

const labelText = computed(() => {
  if (!label.value) return props.type
  return t(label.value.labelKey)
})

const tagType = computed(() => {
  if (!label.value) return undefined
  const color = label.value.color
  if (color === 'primary') return undefined
  if (color === 'info') return 'info' as const
  return color as ElTagType
})

const tagSize = computed<'small' | 'default' | 'large'>(() => {
  if (isSmall.value || !props.size) return 'small'
  return props.size === 'large' ? 'large' : 'default'
})

const tagProps = computed(() => {
  return tagType.value
    ? { type: tagType.value, size: tagSize.value }
    : { size: tagSize.value }
})
</script>

<style scoped>
.dietary-badge {
  border-radius: 999px;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.dietary-badge__icon {
  flex-shrink: 0;
}

.dietary-badge__label {
  line-height: 1.1;
}
</style>
