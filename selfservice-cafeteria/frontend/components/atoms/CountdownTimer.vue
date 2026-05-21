<template>
  <div class="countdown-timer flex items-center gap-2" :class="colorClass">
    <el-icon class="text-2xl"><Timer /></el-icon>
    <el-countdown
      :value="targetDate"
      format="mm:ss"
      class="text-xl font-bold"
      @finish="handleFinish"
    />
  </div>
</template>

<script setup lang="ts">
import { Timer } from '@element-plus/icons-vue'

interface Props {
  seconds: number
  warningThreshold?: number
  dangerThreshold?: number
}

const props = withDefaults(defineProps<Props>(), {
  warningThreshold: 60,
  dangerThreshold: 30
})

const emit = defineEmits<{
  finish: []
  warning: []
  danger: []
}>()

const targetDate = ref(new Date(Date.now() + props.seconds * 1000))
const remainingSeconds = ref(props.seconds)
let interval: ReturnType<typeof setInterval>

const colorClass = computed(() => {
  if (remainingSeconds.value <= props.dangerThreshold) {
    return 'text-danger animate-pulse'
  }
  if (remainingSeconds.value <= props.warningThreshold) {
    return 'text-orange-500'
  }
  return 'text-green-600'
})

watch(() => props.seconds, (newSeconds) => {
  targetDate.value = new Date(Date.now() + newSeconds * 1000)
  remainingSeconds.value = newSeconds
})

onMounted(() => {
  interval = setInterval(() => {
    const remaining = Math.max(0, Math.ceil((targetDate.value.getTime() - Date.now()) / 1000))
    remainingSeconds.value = remaining

    if (remaining === props.warningThreshold) {
      emit('warning')
    }
    if (remaining === props.dangerThreshold) {
      emit('danger')
    }
  }, 1000)
})

onUnmounted(() => {
  if (interval) clearInterval(interval)
})

function handleFinish() {
  remainingSeconds.value = 0
  emit('finish')
}
</script>

<style scoped>
.countdown-timer :deep(.el-statistic__content) {
  font-size: 1.25rem;
  font-weight: 700;
}
</style>
