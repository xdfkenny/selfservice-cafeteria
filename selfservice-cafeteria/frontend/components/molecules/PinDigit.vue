<template>
  <div
    ref="digitRef"
    class="pin-digit w-16 h-16 rounded-xl border-4 flex items-center justify-center transition-all duration-300"
    :class="[
      filled
        ? 'bg-primary border-primary shadow-lg shadow-primary/30'
        : 'bg-surface border-gray-300',
      customClass
    ]"
  >
    <div
      v-if="filled"
      class="w-4 h-4 rounded-full bg-white"
    />
  </div>
</template>

<script setup lang="ts">
import gsap from 'gsap'

interface Props {
  filled: boolean
  customClass?: string
}

const props = withDefaults(defineProps<Props>(), {
  customClass: ''
})

const digitRef = ref<HTMLElement | null>(null)
const wasFilled = ref(false)

watch(() => props.filled, (newVal) => {
  if (newVal && !wasFilled.value && digitRef.value) {
    gsap.fromTo(
      digitRef.value,
      { scale: 0.5, opacity: 0 },
      {
        scale: 1,
        opacity: 1,
        duration: 0.5,
        ease: 'elastic.out(1, 0.5)'
      }
    )
  }
  wasFilled.value = newVal
})

onMounted(() => {
  if (props.filled && digitRef.value) {
    gsap.fromTo(
      digitRef.value,
      { scale: 0.5, opacity: 0 },
      {
        scale: 1,
        opacity: 1,
        duration: 0.5,
        ease: 'elastic.out(1, 0.5)'
      }
    )
  }
  wasFilled.value = props.filled
})
</script>

<style scoped>
.pin-digit {
  min-width: 64px;
  min-height: 64px;
}
</style>
