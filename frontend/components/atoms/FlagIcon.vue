<template>
  <span
    class="flag-icon-wrap"
    :class="{ 'flag-icon-wrap--active': active }"
    :style="wrapStyle"
    role="img"
    :aria-label="countryCode"
  >
    <span
      :class="`fi fi-${countryCode}`"
      :style="flagStyle"
    />
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  countryCode: string
  active?: boolean
  size?: number
}>(), {
  active: false,
  size: 48,
})

const wrapStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
}))

const flagStyle = computed((): Record<string, string> => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
  fontSize: `${props.size * 0.8}px`,
  borderRadius: '50%',
  objectFit: 'cover',
}))
</script>

<style scoped>
.flag-icon-wrap {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  overflow: hidden;
  border: 2px solid transparent;
  transition: border-color var(--duration-fast) var(--ease-spring), box-shadow var(--duration-fast) var(--ease-spring), transform var(--duration-fast) var(--ease-spring);
  flex-shrink: 0;
  touch-action: manipulation;
}

.flag-icon-wrap--active {
  border-color: var(--el-color-primary, #1a365d);
  box-shadow: 0 0 0 3px var(--el-color-primary-light-7, #a0b8e8);
  transform: scale(1.05);
}

.flag-icon-wrap :deep(.fi) {
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background-size: cover;
  background-position: center;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
}
</style>
