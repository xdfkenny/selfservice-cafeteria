<template>
  <div class="lottie-wrapper" :style="{ width: lottieWidth, height: lottieHeight }">
    <Suspense>
      <template #default>
        <ClientOnly>
          <component
            :is="LottieComponent"
            v-if="LottieComponent"
            :animation-data="animationData"
            :auto-play="autoplay"
            :loop="loop"
            :speed="speed"
            class="lottie-wrapper__player"
            @on-complete="handleComplete"
            @on-loop-complete="handleLoopComplete"
          />
        </ClientOnly>
      </template>
      <template #fallback>
        <div class="lottie-wrapper__skeleton">
          <el-skeleton animated>
            <el-skeleton-item variant="image" :style="skeletonStyle" />
          </el-skeleton>
        </div>
      </template>
    </Suspense>
  </div>
</template>

<script setup lang="ts">
import { ref, shallowRef, computed, onMounted } from 'vue'

const props = withDefaults(defineProps<{
  path: string
  autoplay?: boolean
  loop?: boolean
  speed?: number
  width?: string
  height?: string
}>(), {
  autoplay: true,
  loop: false,
  speed: 1,
})

const emit = defineEmits<{
  complete: []
  loopComplete: []
}>()

const LottieComponent = shallowRef<any>(null)
const animationData = ref<any>(null)

const lottieWidth = computed(() => props.width || '100%')
const lottieHeight = computed(() => props.height || '100%')

const skeletonStyle = computed(() => ({
  width: lottieWidth.value,
  height: lottieHeight.value,
  minHeight: '100px',
  borderRadius: '12px',
}))

onMounted(async () => {
  try {
    const module = await import('vue3-lottie')
    LottieComponent.value = module.Vue3Lottie || module.default

    if (props.path.endsWith('.json')) {
      const jsonData = await fetch(props.path).then(r => r.json())
      animationData.value = jsonData
    }
  } catch {
  }
})

function handleComplete() {
  emit('complete')
}

function handleLoopComplete() {
  emit('loopComplete')
}
</script>

<style scoped>
.lottie-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
}

.lottie-wrapper__player {
  width: 100%;
  height: 100%;
}

.lottie-wrapper__skeleton {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.lottie-wrapper__skeleton :deep(.el-skeleton) {
  width: 100%;
  height: 100%;
}

.lottie-wrapper__skeleton :deep(.el-skeleton__item) {
  width: 100%;
  height: 100%;
}
</style>
