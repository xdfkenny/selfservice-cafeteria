<template>
  <el-tag
    :type="label?.color"
    :size="small ? 'small' : 'default'"
    class="dietary-badge"
    :class="{ 'dietary-badge--small': small }"
    effect="light"
    round
  >
    <el-icon v-if="showIcon && label" :size="small ? 14 : 18" class="dietary-badge__icon">
      <component :is="iconComponent" />
    </el-icon>
    <span class="dietary-badge__label">{{ labelText }}</span>
  </el-tag>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import { DIETARY_LABELS } from '~/constants/dietary'
import type { Component } from 'vue'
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

const iconComponent = computed<Component | null>(() => {
  if (!label.value?.icon) return null
  const icons = ElementPlusIconsVue as Record<string, Component>
  return icons[label.value.icon] || null
})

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
  gap: 4px;
  padding: 6px 14px;
  font-weight: 500;
  border: none;
  min-height: 32px;
  touch-action: manipulation;
}

.dietary-badge--small {
  padding: 4px 10px;
  min-height: 24px;
  font-size: 13px;
}

.dietary-badge__icon {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
}

.dietary-badge__label {
  line-height: 1.2;
}

.dietary-badge :deep(.el-tag__content) {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
</style>
