<template>
  <el-icon :size="iconSize" :color="color || undefined" class="kiosk-icon">
    <component :is="resolvedIcon" v-if="resolvedIcon" />
  </el-icon>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import type { Component } from 'vue'

const props = withDefaults(defineProps<{
  name: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  color?: string
}>(), {
  size: 'md',
})

const sizeMap: Record<string, number> = {
  sm: 20,
  md: 28,
  lg: 36,
  xl: 48,
}

const iconSize = computed(() => sizeMap[props.size] || 28)

const resolvedIcon = computed<Component | null>(() => {
  const icons = ElementPlusIconsVue as Record<string, Component>
  return icons[props.name] || null
})
</script>

<style scoped>
.kiosk-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: color 0.2s ease;
}
</style>
