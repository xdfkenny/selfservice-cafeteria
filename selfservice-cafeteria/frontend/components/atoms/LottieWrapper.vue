<template>
  <div class="lottie-wrapper relative">
    <el-skeleton
      v-if="isLoading"
      animated
      class="absolute inset-0"
    >
      <template #template>
        <el-skeleton-item variant="image" class="w-full h-full" />
      </template>
    </el-skeleton>

    <Vue3Lottie
      v-if="shouldLoad"
      :animation-data="animationData"
      :height="height"
      :width="width"
      :loop="loop"
      :autoplay="autoplay"
      :speed="speed"
      class="transition-opacity duration-300"
      :class="{ 'opacity-0': isLoading, 'opacity-100': !isLoading }"
      @on-animation-loaded="handleLoaded"
      @on-animation-error="handleError"
    />
  </div>
</template>

<script setup lang="ts">
import { Vue3Lottie } from 'vue3-lottie'

interface Props {
  name: string
  width?: string | number
  height?: string | number
  loop?: boolean
  autoplay?: boolean
  speed?: number
  lazy?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  width: '100%',
  height: '100%',
  loop: true,
  autoplay: true,
  speed: 1,
  lazy: true
})

const isLoading = ref(true)
const hasError = ref(false)
const animationData = ref<any>(null)
const shouldLoad = ref(!props.lazy)

const observer = ref<IntersectionObserver | null>(null)
const wrapperRef = ref<HTMLElement | null>(null)

async function loadAnimation() {
  try {
    isLoading.value = true
    hasError.value = false
    const data = await import(`../../public/lottie/${props.name}.json`)
    animationData.value = data.default || data
    shouldLoad.value = true
  } catch (error) {
    console.error(`Failed to load lottie animation: ${props.name}`, error)
    hasError.value = true
    isLoading.value = false
  }
}

function handleLoaded() {
  isLoading.value = false
}

function handleError() {
  hasError.value = true
  isLoading.value = false
}

onMounted(() => {
  if (props.lazy) {
    observer.value = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            shouldLoad.value = true
            loadAnimation()
            observer.value?.disconnect()
          }
        })
      },
      { rootMargin: '100px' }
    )

    if (wrapperRef.value) {
      observer.value.observe(wrapperRef.value)
    }
  } else {
    loadAnimation()
  }
})

onUnmounted(() => {
  observer.value?.disconnect()
})

watch(() => props.name, () => {
  if (shouldLoad.value) {
    loadAnimation()
  }
})
</script>
