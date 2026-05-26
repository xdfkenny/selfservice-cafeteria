<template>
  <div class="quantity-stepper" :class="{ 'quantity-stepper--disabled': disabled }">
    <button
      class="quantity-stepper__btn quantity-stepper__btn--minus"
      :disabled="disabled || internalValue <= min"
      :aria-label="decreaseLabel"
      @mousedown="startLongPress('decrement')"
      @mouseup="stopLongPress"
      @mouseleave="stopLongPress"
      @touchstart.prevent="startLongPress('decrement')"
      @touchend="stopLongPress"
      @touchcancel="stopLongPress"
      @click="decrement"
    >
      <KioskIcon name="remove" size="sm" tone="default" />
    </button>

    <div class="quantity-stepper__value" aria-live="polite">
      <span class="quantity-stepper__number">{{ internalValue }}</span>
    </div>

    <button
      class="quantity-stepper__btn quantity-stepper__btn--plus"
      :disabled="disabled || internalValue >= max"
      :aria-label="increaseLabel"
      @mousedown="startLongPress('increment')"
      @mouseup="stopLongPress"
      @mouseleave="stopLongPress"
      @touchstart.prevent="startLongPress('increment')"
      @touchend="stopLongPress"
      @touchcancel="stopLongPress"
      @click="increment"
    >
      <KioskIcon name="add" size="sm" tone="default" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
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

const decreaseLabel = computed(() => t('common.decrease'))
const increaseLabel = computed(() => t('common.increase'))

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
  longPressTimer.value = setInterval(() => {
    if (longPressAction.value === 'increment') {
      increment()
    } else {
      decrement()
    }
  }, 120)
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
  min-height: 56px;
  overflow: hidden;
  border: 1px solid var(--kiosk-border);
  border-radius: 18px;
  background: rgba(255, 251, 244, 0.96);
  box-shadow: var(--kiosk-shadow-soft);
}

.quantity-stepper--disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.quantity-stepper__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border: none;
  background: transparent;
  color: var(--kiosk-text);
  cursor: pointer;
  transition: background 0.15s ease, transform 0.1s ease;
}

.quantity-stepper__btn:hover:not(:disabled) {
  background: rgba(20, 110, 104, 0.08);
}

.quantity-stepper__btn:active:not(:disabled) {
  background: rgba(20, 110, 104, 0.14);
  transform: scale(0.94);
}

.quantity-stepper__btn:disabled {
  color: var(--kiosk-text-subtle);
  cursor: not-allowed;
}

.quantity-stepper__btn--minus {
  border-right: 1px solid var(--kiosk-border);
}

.quantity-stepper__btn--plus {
  border-left: 1px solid var(--kiosk-border);
}

.quantity-stepper__value {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 58px;
  height: 56px;
  padding: 0 18px;
  background: rgba(243, 235, 224, 0.72);
}

.quantity-stepper__number {
  font-family: var(--kiosk-display-font);
  font-size: 1.45rem;
  font-weight: 700;
  line-height: 1;
  color: var(--kiosk-text);
}
</style>
