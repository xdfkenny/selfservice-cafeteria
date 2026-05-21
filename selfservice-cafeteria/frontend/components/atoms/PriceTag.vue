<template>
  <span class="price-tag inline-flex items-center gap-1 font-bold" :class="sizeClass">
    <span v-if="showSymbol" class="text-primary">{{ symbol }}</span>
    <span :class="[animated ? 'tabular-nums' : '']">{{ displayPrice }}</span>
    <span v-if="suffix" class="text-sm text-gray-500">{{ suffix }}</span>
  </span>
</template>

<script setup lang="ts">
interface Props {
  price: number
  animated?: boolean
  duration?: number
  size?: 'sm' | 'md' | 'lg' | 'xl'
  showSymbol?: boolean
  suffix?: string
  compact?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  animated: false,
  duration: 800,
  size: 'md',
  showSymbol: true,
  suffix: '',
  compact: false
})

const { formatPrice, formatPriceCompact, symbol } = useCurrency()

const sizeClass = computed(() => {
  switch (props.size) {
    case 'sm': return 'text-lg'
    case 'md': return 'text-2xl'
    case 'lg': return 'text-3xl'
    case 'xl': return 'text-4xl'
    default: return 'text-2xl'
  }
})

const targetPrice = computed(() => props.price)
const displayPrice = ref(props.compact ? formatPriceCompact(props.price) : formatPrice(props.price))
const isAnimating = ref(false)

watch(targetPrice, (newVal, oldVal) => {
  if (!props.animated || isAnimating.value) {
    displayPrice.value = props.compact ? formatPriceCompact(newVal) : formatPrice(newVal)
    return
  }

  isAnimating.value = true
  const startTime = performance.now()
  const startVal = oldVal ?? 0
  const endVal = newVal
  const diff = endVal - startVal

  function animate(currentTime: number) {
    const elapsed = currentTime - startTime
    const progress = Math.min(elapsed / props.duration, 1)
    const easeProgress = 1 - Math.pow(1 - progress, 3)
    const currentVal = startVal + diff * easeProgress
    displayPrice.value = props.compact ? formatPriceCompact(Math.round(currentVal)) : formatPrice(Math.round(currentVal))

    if (progress < 1) {
      requestAnimationFrame(animate)
    } else {
      isAnimating.value = false
      displayPrice.value = props.compact ? formatPriceCompact(endVal) : formatPrice(endVal)
    }
  }

  requestAnimationFrame(animate)
}, { immediate: true })

onMounted(() => {
  displayPrice.value = props.compact ? formatPriceCompact(props.price) : formatPrice(props.price)
})
</script>
