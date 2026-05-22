<template>
  <div class="quantity-stepper" :class="{ 'quantity-stepper--disabled': disabled }">
    <button
      class="quantity-stepper__btn quantity-stepper__btn--minus"
      :disabled="disabled || internalValue <= min"
      :aria-label="t('common.decrease')"
      @mousedown="startLongPress('decrement')"
      @mouseup="stopLongPress"
      @mouseleave="stopLongPress"
      @touchstart.prevent="startLongPress('decrement')"
      @touchend="stopLongPress"
      @touchcancel="stopLongPress"
      @click="decrement"
    >
      <el-icon :size="28">
        <Minus />
      </el-icon>
    </button>

    <div class="quantity-stepper__value" aria-live="polite">
      <span class="quantity-stepper__number">{{ internalValue }}</span>
    </div>

    <button
      class="quantity-stepper__btn quantity-stepper__btn--plus"
      :disabled="disabled || internalValue >= max"
      :aria-label="t('common.increase')"
      @mousedown="startLongPress('increment')"
      @mouseup="stopLongPress"
      @mouseleave="stopLongPress"
      @touchstart.prevent="startLongPress('increment')"
      @touchend="stopLongPress"
      @touchcancel="stopLongPress"
      @click="increment"
    >
      <el-icon :size="28">
        <Plus />
      </el-icon>
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { Minus, Plus } from '@element-plus/icons-vue'
import { useI18n } from '#imports'

const { t } = useI18n()

const props = withDefaults(defineProps<{
  modelValue: number
  min?: number
  max?: number
  disabled?: boolean
}>(), {
  min: 1,
  max: 99,
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

const internalValue = ref(props.modelValue)
const longPressTimer = ref<ReturnType<typeof setInterval> | null>(null)
const longPressAction = ref<'increment' | 'decrement' | null>(null)

watch(() => props.modelValue, (val: number) => {
  internalValue.value = val
})

function emitValue(val: number) {
  const clamped = Math.max(props.min, Math.min(props.max, val))
  internalValue.value = clamped
  emit('update:modelValue', clamped)
}

function increment() {
  if (internalValue.value < props.max) {
    emitValue(internalValue.value + 1)
  }
}

function decrement() {
  if (internalValue.value > props.min) {
    emitValue(internalValue.value - 1)
  }
}

function startLongPress(action: 'increment' | 'decrement') {
  if (props.disabled) return
  stopLongPress()
  longPressAction.value = action
  const repeatDelay = 120
  longPressTimer.value = setInterval(() => {
    if (longPressAction.value === 'increment') {
      increment()
    } else {
      decrement()
    }
  }, repeatDelay)
}

function stopLongPress() {
  if (longPressTimer.value) {
    clearInterval(longPressTimer.value)
    longPressTimer.value = null
  }
  longPressAction.value = null
}
</script>

<style scoped>
.quantity-stepper {
  display: inline-flex;
  align-items: center;
  gap: 0;
  border: 2px solid var(--el-border-color, #e2e8f0);
  border-radius: 16px;
  background: var(--el-bg-color, #ffffff);
  overflow: hidden;
  transition: border-color 0.2s ease, background 0.2s ease;
  min-height: 64px;
}

.quantity-stepper--disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.quantity-stepper__btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  min-width: 64px;
  min-height: 64px;
  border: none;
  background: transparent;
  color: var(--el-color-primary, #1a365d);
  cursor: pointer;
  touch-action: manipulation;
  transition: background 0.15s ease, color 0.15s ease;
  padding: 0;
  -webkit-tap-highlight-color: transparent;
  user-select: none;
}

.quantity-stepper__btn:hover:not(:disabled) {
  background: var(--el-color-primary-light-9, #ebf4ff);
}

.quantity-stepper__btn:active:not(:disabled) {
  background: var(--el-color-primary-light-7, #a0b8e8);
  transform: scale(0.92);
  transition: transform 0.05s ease;
}

.quantity-stepper__btn:disabled {
  color: var(--el-text-color-placeholder, #cbd5e0);
  cursor: not-allowed;
}

.quantity-stepper__btn--minus {
  border-right: 2px solid var(--el-border-color-light, #e2e8f0);
}

.quantity-stepper__btn--plus {
  border-left: 2px solid var(--el-border-color-light, #e2e8f0);
}

.quantity-stepper__value {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 64px;
  height: 64px;
  padding: 0 20px;
  font-size: 28px;
  font-weight: 700;
  color: var(--el-text-color-primary, #2d3748);
  font-variant-numeric: tabular-nums;
  background: var(--el-fill-color-lighter, #f7fafc);
}

.quantity-stepper__number {
  line-height: 1;
}
</style>
