<template>
  <div
    class="flag-icon-wrapper inline-flex items-center justify-center rounded-full overflow-hidden border-4 transition-all"
    :class="[
      sizeClass,
      active ? 'border-primary ring-4 ring-primary/30' : 'border-gray-200'
    ]"
    :title="countryCode.toUpperCase()"
  >
    <span
      class="fi"
      :class="`fi-${countryCode.toLowerCase()}`"
      :style="flagStyle"
    />
  </div>
</template>

<script setup lang="ts">
interface Props {
  countryCode: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  active?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  size: 'md',
  active: false
})

const sizeClass = computed(() => {
  switch (props.size) {
    case 'sm': return 'w-8 h-8'
    case 'md': return 'w-12 h-12'
    case 'lg': return 'w-16 h-16'
    case 'xl': return 'w-20 h-20'
    default: return 'w-12 h-12'
  }
})

const flagStyle = computed(() => {
  const sizes = {
    sm: '32px',
    md: '48px',
    lg: '64px',
    xl: '80px'
  }
  return {
    width: sizes[props.size] || '48px',
    height: sizes[props.size] || '48px',
    display: 'inline-block',
    backgroundSize: 'cover',
    borderRadius: '50%'
  }
})
</script>

<style scoped>
.flag-icon-wrapper {
  transition: all 0.3s ease;
}

.flag-icon-wrapper:active {
  transform: scale(0.95);
}
</style>
