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
      <el-icon :size="32" color="var(--kiosk-danger)"><Lock /></el-icon>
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
  gap: 20px;
  width: 100%;
  padding: 8px 0 0;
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
  color: var(--kiosk-danger);
  font-weight: 800;
  margin: 0;
}

.pin-display {
  display: flex;
  gap: 14px;
  justify-content: center;
  padding: 8px 0 2px;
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
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 2px solid var(--kiosk-border);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: border-color 0.2s, background 0.2s;
}

.pin-digit.filled {
  border-color: var(--kiosk-primary);
  background: var(--kiosk-primary);
}

.pin-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--kiosk-surface-strong);
  animation: fill-dot 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55);
}

.pin-attempts {
  font-size: 0.85rem;
  color: var(--kiosk-text-muted);
  font-weight: 700;
}

.pin-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(76px, 92px));
  gap: 12px;
  justify-content: center;
  width: min(100%, 324px);
}

.pin-key {
  width: 100%;
  aspect-ratio: 1;
  min-height: 76px;
  border-radius: 18px;
  border: 1px solid var(--kiosk-border);
  background: linear-gradient(180deg, var(--kiosk-surface-strong) 0%, var(--kiosk-surface-soft) 100%);
  font-size: 1.75rem;
  font-weight: 900;
  color: var(--kiosk-text);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.06);
  transition: background 0.15s, transform 0.1s, box-shadow 0.15s;
  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
}

.pin-helper {
  margin: -10px 0 0;
  color: var(--kiosk-text-muted);
  font-size: 0.9rem;
  font-weight: 700;
  text-align: center;
}

.pin-key:hover:not(:disabled) {
  background: var(--kiosk-surface-strong);
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.1);
}

.pin-key:active:not(:disabled) {
  background: var(--kiosk-page-bg);
  transform: scale(0.96);
}

.pin-key:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.pin-key--backspace {
  font-size: 1rem;
  color: var(--kiosk-text-muted);
}

.pin-key--submit {
  flex-direction: column;
  gap: 2px;
  color: var(--kiosk-surface-strong);
  background: linear-gradient(180deg, var(--kiosk-primary) 0%, var(--kiosk-primary-strong) 100%);
  border-color: var(--kiosk-primary);
  box-shadow: 0 12px 26px rgba(22, 119, 255, 0.28);
}

.pin-key-text {
  font-size: 0.68rem;
  font-weight: 800;
  line-height: 1;
}

.pin-key--submit:hover:not(:disabled) {
  background: linear-gradient(180deg, var(--el-color-primary-light-3) 0%, var(--kiosk-primary-strong) 100%);
}

.pin-key--submit:disabled {
  background: var(--el-border-color-lighter);
  color: var(--el-text-color-placeholder);
  border-color: var(--kiosk-border);
  box-shadow: none;
}

:global(html.viewport-phone) .pin-grid {
  width: min(100%, 360px);
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

:global(html.viewport-phone) .pin-key {
  min-height: 78px;
  font-size: 1.6rem;
}
</style>
