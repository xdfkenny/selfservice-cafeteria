<template>
  <div class="countdown-timer" :class="statusClass">
    <el-progress
      type="circle"
      :percentage="percentage"
      :stroke-width="8"
      :color="progressColor"
      :width="120"
    >
      <span class="countdown-timer__time">
        <span class="countdown-timer__digits">{{ formatted }}</span>
        <span class="countdown-timer__label">{{ t('session.secondsRemaining', { seconds: remaining }) }}</span>
      </span>
    </el-progress>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount, onMounted } from 'vue'
import { useI18n } from '#imports'

const { t } = useI18n()

const props = withDefaults(defineProps<{
  seconds: number
  warningThreshold?: number
  criticalThreshold?: number
}>(), {
  warningThreshold: 10,
  criticalThreshold: 5,
})

const emit = defineEmits<{
  expired: []
  tick: [seconds: number]
}>()

const remaining = ref(props.seconds)
let timer: ReturnType<typeof setInterval> | null = null

function startTimer() {
  stopTimer()
  remaining.value = props.seconds
  timer = setInterval(() => {
    if (remaining.value <= 0) {
      stopTimer()
      emit('expired')
      return
    }
    remaining.value--
    emit('tick', remaining.value)
  }, 1000)
}

function stopTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

watch(() => props.seconds, () => {
  remaining.value = props.seconds

  if (import.meta.client) {
    startTimer()
  }
}, { immediate: true })

onMounted(() => {
  startTimer()
})

onBeforeUnmount(() => {
  stopTimer()
})

const percentage = computed(() => {
  if (props.seconds <= 0) return 0
  return Math.max(0, Math.round((remaining.value / props.seconds) * 100))
})

const formatted = computed(() => {
  const mins = Math.floor(remaining.value / 60)
  const secs = remaining.value % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
})

const statusClass = computed(() => {
  if (remaining.value <= props.criticalThreshold) return 'countdown-timer--critical'
  if (remaining.value <= props.warningThreshold) return 'countdown-timer--warning'
  return 'countdown-timer--normal'
})

const progressColor = computed(() => {
  if (remaining.value <= props.criticalThreshold) return 'var(--kiosk-danger)'
  if (remaining.value <= props.warningThreshold) return 'var(--kiosk-warning)'
  return 'var(--kiosk-success)'
})
</script>

<style scoped>
.countdown-timer {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: opacity 0.3s ease;
}

.countdown-timer :deep(.el-progress__text) {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.countdown-timer :deep(.el-progress-circle) {
  filter: drop-shadow(0 2px 4px rgba(15, 23, 42, 0.1));
}

.countdown-timer__time {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.countdown-timer__digits {
  font-size: 28px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.05em;
  line-height: 1;
}

.countdown-timer__label {
  font-size: 11px;
  font-weight: 500;
  color: var(--kiosk-text-muted);
  white-space: nowrap;
}

.countdown-timer--normal .countdown-timer__digits {
  color: var(--kiosk-success);
}

.countdown-timer--warning .countdown-timer__digits {
  color: var(--kiosk-warning);
}

.countdown-timer--critical .countdown-timer__digits {
  color: var(--kiosk-danger);
  animation: countdown-pulse 1s ease-in-out infinite;
}

.countdown-timer--critical :deep(.el-progress-circle) {
  filter: drop-shadow(0 2px 8px rgba(217, 54, 62, 0.3));
}

@keyframes countdown-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}
</style>
