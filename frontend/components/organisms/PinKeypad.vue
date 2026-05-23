<script setup lang="ts">
import { ref, computed } from 'vue'
import { Check, Delete, Lock } from '@element-plus/icons-vue'
import { useI18n } from '#imports'

const props = withDefaults(defineProps<{
  minDigits?: number
  maxDigits?: number
  showAttempts?: boolean
  currentAttempts?: number
  maxAttempts?: number
}>(), {
  minDigits: 4,
  maxDigits: 6,
  showAttempts: true,
  currentAttempts: 0,
  maxAttempts: 3,
})

const emit = defineEmits<{
  complete: [pin: string]
  back: []
  lockout: []
}>()

const { t } = useI18n()

const digits = ref<string[]>([])
const isShaking = ref(false)

const isLockedOut = computed(() => props.currentAttempts >= props.maxAttempts)

const digitCount = computed(() => digits.value.length)
const canSubmit = computed(() => digits.value.length >= props.minDigits)

function addDigit(d: string) {
  if (isLockedOut.value) return
  if (digits.value.length >= props.maxDigits) return
  digits.value.push(d)
  if (digits.value.length === props.maxDigits) {
    setTimeout(() => {
      emit('complete', digits.value.join(''))
    }, 150)
  }
}

function submitPin() {
  if (isLockedOut.value || !canSubmit.value) return
  emit('complete', digits.value.join(''))
}

function removeDigit() {
  if (isLockedOut.value) return
  if (digits.value.length === 0) return
  digits.value.pop()
}

function clearAll() {
  digits.value = []
}

function triggerError() {
  isShaking.value = true
  clearAll()
  setTimeout(() => {
    isShaking.value = false
    if (props.currentAttempts + 1 >= props.maxAttempts) {
      emit('lockout')
    }
  }, 600)
}

const keypadKeys = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['submit', '0', 'backspace'],
]

defineExpose({ triggerError, clearAll })
</script>

<template>
  <div class="pin-keypad">
    <div v-if="isLockedOut" class="pin-locked">
      <el-icon :size="32" color="#e53e3e"><Lock /></el-icon>
      <p>{{ t('auth.pin.locked') }}</p>
      <el-button type="primary" size="large" @click="emit('back')">
        {{ t('common.back') }}
      </el-button>
    </div>

    <template v-else>
      <div class="pin-display" :class="{ shake: isShaking }">
        <div
          v-for="i in maxDigits"
          :key="i"
          class="pin-digit-wrapper"
        >
          <div :class="['pin-digit', { filled: i <= digitCount }]">
            <div v-if="i <= digitCount" class="pin-dot" />
          </div>
        </div>
      </div>

      <div v-if="showAttempts" class="pin-attempts">
        {{ t('auth.pin.attempts', { current: currentAttempts + 1, max: maxAttempts }) }}
      </div>
      <p class="pin-helper">{{ t('auth.pin.enterPin', { length: `${minDigits}-${maxDigits}` }) }}</p>

      <div class="pin-grid">
        <template v-for="(row, rowIdx) in keypadKeys" :key="rowIdx">
          <button
            v-for="key in row"
            :key="key"
            :class="['pin-key', { 'pin-key--backspace': key === 'backspace', 'pin-key--submit': key === 'submit' }]"
            :disabled="isLockedOut || (key === 'submit' && !canSubmit)"
            :aria-label="key === 'submit' ? t('common.confirm') : key === 'backspace' ? t('common.back') : key"
            @click="key === 'backspace' ? removeDigit() : key === 'submit' ? submitPin() : addDigit(key)"
          >
            <template v-if="key === 'backspace'">
              <el-icon :size="28"><Delete /></el-icon>
            </template>
            <template v-else-if="key === 'submit'">
              <el-icon :size="30"><Check /></el-icon>
              <span class="pin-key-text">{{ t('common.confirm') }}</span>
            </template>
            <template v-else-if="key">
              {{ key }}
            </template>
          </button>
        </template>
      </div>
    </template>
  </div>
</template>

<style scoped>
.pin-keypad {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24px;
  padding: 20px;
}

.pin-locked {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 40px;
  text-align: center;
}

.pin-locked p {
  font-size: 1.1rem;
  color: #e53e3e;
  font-weight: 600;
  margin: 0;
}

.pin-display {
  display: flex;
  gap: 16px;
  justify-content: center;
  padding: 8px 0;
}

.pin-display.shake {
  animation: shake 0.5s ease-in-out;
}

.pin-digit-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
}

.pin-digit {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 2px solid #cbd5e0;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: border-color 0.2s, background 0.2s;
}

.pin-digit.filled {
  border-color: #1a365d;
  background: #1a365d;
}

.pin-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #fff;
  animation: fill-dot 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55);
}

.pin-attempts {
  font-size: 0.85rem;
  color: #718096;
  font-weight: 500;
}

.pin-grid {
  display: grid;
  grid-template-columns: repeat(3, 80px);
  gap: 12px;
  justify-content: center;
}

.pin-key {
  width: 84px;
  height: 80px;
  border-radius: 50%;
  border: 2px solid #e2e8f0;
  background: #fff;
  font-size: 1.75rem;
  font-weight: 600;
  color: #2d3748;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s, transform 0.1s;
  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
}

.pin-helper {
  margin: -14px 0 0;
  color: #718096;
  font-size: 0.9rem;
  font-weight: 600;
  text-align: center;
}

.pin-key:hover:not(:disabled) {
  background: #f7fafc;
}

.pin-key:active:not(:disabled) {
  background: #edf2f7;
  transform: scale(0.92);
}

.pin-key:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.pin-key--backspace {
  font-size: 1rem;
  color: #718096;
}

.pin-key--submit {
  flex-direction: column;
  gap: 2px;
  color: #fff;
  background: #1a365d;
  border-color: #1a365d;
}

.pin-key-text {
  font-size: 0.68rem;
  font-weight: 800;
  line-height: 1;
}

.pin-key--submit:hover:not(:disabled) {
  background: #2a4a7f;
}

.pin-key--submit:disabled {
  background: #edf2f7;
  color: #a0aec0;
  border-color: #e2e8f0;
}
</style>
