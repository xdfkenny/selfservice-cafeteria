<template>
  <el-tag
    :type="tagType"
    size="small"
    class="dietary-badge"
    :class="{ 'dietary-badge--small': small }"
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
  </el-tag>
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

const tagType = computed(() => {
  if (!label.value) return '' as const
  const color = label.value.color
  if (color === 'primary') return '' as const
  if (color === 'info') return 'info' as const
  return color as 'success' | 'warning' | 'danger' | ''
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
