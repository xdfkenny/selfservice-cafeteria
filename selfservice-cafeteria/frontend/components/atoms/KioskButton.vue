<template>
  <el-button
    :type="buttonType"
    size="large"
    :class="[
      'kiosk-button min-h-[56px] min-w-[56px] text-lg font-bold relative overflow-hidden',
      variant === 'ghost' ? 'bg-transparent border-2' : '',
      customClass
    ]"
    v-bind="$attrs"
    @click="handleClick"
  >
    <slot />
    <span
      v-for="ripple in ripples"
      :key="ripple.id"
      class="ripple"
      :style="{
        left: ripple.x + 'px',
        top: ripple.y + 'px'
      }"
      @animationend="removeRipple(ripple.id)"
    />
  </el-button>
</template>

<script setup lang="ts">
interface Props {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  customClass?: string
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'primary',
  customClass: ''
})

const emit = defineEmits<{
  click: [event: MouseEvent]
}>()

interface Ripple {
  id: number
  x: number
  y: number
}

const ripples = ref<Ripple[]>([])
let rippleId = 0

const buttonType = computed(() => {
  switch (props.variant) {
    case 'primary': return 'primary'
    case 'secondary': return 'success'
    case 'danger': return 'danger'
    case 'ghost': return 'default'
    default: return 'primary'
  }
})

function handleClick(event: MouseEvent) {
  const button = event.currentTarget as HTMLElement
  const rect = button.getBoundingClientRect()
  const x = event.clientX - rect.left
  const y = event.clientY - rect.top

  ripples.value.push({ id: ++rippleId, x, y })
  emit('click', event)
}

function removeRipple(id: number) {
  ripples.value = ripples.value.filter(r => r.id !== id)
}
</script>

<style scoped>
.kiosk-button {
  position: relative;
  overflow: hidden;
}

.ripple {
  position: absolute;
  width: 20px;
  height: 20px;
  background: rgba(255, 255, 255, 0.4);
  border-radius: 50%;
  transform: scale(0);
  animation: ripple-animation 0.6s ease-out;
  pointer-events: none;
}

@keyframes ripple-animation {
  to {
    transform: scale(20);
    opacity: 0;
  }
}
</style>
