<script setup lang="ts">
import { computed, ref } from 'vue'
import { SUPPORT_PRESENTATION } from '~/constants/kioskPresentation'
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
const remainingSlots = computed(() => Math.max(0, props.maxDigits - digits.value.length))

const keypadKeys = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['backspace', '0', 'submit'],
] as const

function addDigit(digit: string) {
  if (isLockedOut.value || digits.value.length >= props.maxDigits) return
  digits.value.push(digit)

  if (digits.value.length === props.maxDigits) {
    setTimeout(() => {
      emit('complete', digits.value.join(''))
    }, 140)
  }
}

function submitPin() {
  if (isLockedOut.value || !canSubmit.value) return
  emit('complete', digits.value.join(''))
}

function removeDigit() {
  if (isLockedOut.value || digits.value.length === 0) return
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
  }, 560)
}

function handleKey(key: string) {
  if (key === 'backspace') {
    removeDigit()
    return
  }

  if (key === 'submit') {
    submitPin()
    return
  }

  addDigit(key)
}

defineExpose({ triggerError, clearAll })
</script>

<template>
  <div class="pin-keypad">
    <div v-if="isLockedOut" class="pin-keypad__locked kiosk-surface kiosk-surface--strong">
      <div class="pin-keypad__locked-icon">
        <KioskIcon
          :name="SUPPORT_PRESENTATION.lock.icon"
          size="xl"
          :tone="SUPPORT_PRESENTATION.lock.tone"
          :filled="Boolean(SUPPORT_PRESENTATION.lock.filled)"
        />
      </div>
      <h3 class="pin-keypad__locked-title">{{ t('auth.pin.locked') }}</h3>
      <p class="pin-keypad__locked-copy">{{ t('auth.manual.helpHint') }}</p>
      <KioskButton variant="primary" size="large" icon="arrow_back" @click="emit('back')">
        {{ t('common.back') }}
      </KioskButton>
    </div>

    <template v-else>
      <div class="pin-keypad__display" :class="{ 'pin-keypad__display--shake': isShaking }">
        <div class="pin-keypad__dots">
          <div v-for="index in maxDigits" :key="index" class="pin-keypad__dot-shell" :class="{ 'pin-keypad__dot-shell--filled': index <= digitCount }">
            <span v-if="index <= digitCount" class="pin-keypad__dot" />
          </div>
        </div>
        <div class="pin-keypad__meta">
          <span v-if="showAttempts" class="pin-keypad__attempts">
            {{ t('auth.pin.attempts', { current: currentAttempts + 1, max: maxAttempts }) }}
          </span>
          <span class="pin-keypad__helper">
            {{ t('auth.pin.enterPin', { length: `${minDigits}-${maxDigits}` }) }}
          </span>
          <span class="pin-keypad__slots">{{ remainingSlots }} slots open</span>
        </div>
      </div>

      <div class="pin-keypad__grid">
        <button
          v-for="key in keypadKeys.flat()"
          :key="key"
          type="button"
          :class="[
            'pin-keypad__key',
            {
              'pin-keypad__key--action': key === 'backspace',
              'pin-keypad__key--submit': key === 'submit',
            },
          ]"
          :disabled="isLockedOut || (key === 'submit' && !canSubmit)"
          :aria-label="key === 'submit' ? t('common.confirm') : key === 'backspace' ? t('common.delete') : key"
          @click="handleKey(key)"
        >
          <template v-if="key === 'backspace'">
            <KioskIcon name="backspace" size="lg" tone="muted" />
          </template>
          <template v-else-if="key === 'submit'">
            <KioskIcon name="check" size="lg" tone="default" :filled="true" />
            <span class="pin-keypad__submit-copy">{{ t('common.confirm') }}</span>
          </template>
          <template v-else>
            <span class="pin-keypad__digit">{{ key }}</span>
          </template>
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.pin-keypad {
  width: min(100%, 420px);
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.pin-keypad__locked {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 28px;
  text-align: center;
  border-radius: 30px;
}

.pin-keypad__locked-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 90px;
  height: 90px;
  border-radius: 28px;
  background: rgba(216, 85, 64, 0.1);
}

.pin-keypad__locked-title {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.9rem;
  line-height: 0.95;
  text-transform: uppercase;
  color: var(--kiosk-danger);
}

.pin-keypad__locked-copy {
  margin: 0;
  max-width: 20rem;
  color: var(--kiosk-text-muted);
  font-size: 0.96rem;
  font-weight: 700;
}

.pin-keypad__display {
  padding: 22px 20px;
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 28px;
  background: linear-gradient(180deg, rgba(255, 251, 244, 0.96) 0%, rgba(243, 235, 224, 0.92) 100%);
  box-shadow: var(--kiosk-shadow-soft);
}

.pin-keypad__display--shake {
  animation: pin-shake 0.45s ease;
}

.pin-keypad__dots {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 10px;
}

.pin-keypad__dot-shell {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 52px;
  border-radius: 18px;
  border: 1px dashed rgba(20, 110, 104, 0.26);
  background: rgba(255, 255, 255, 0.56);
}

.pin-keypad__dot-shell--filled {
  border-style: solid;
  border-color: rgba(20, 110, 104, 0.42);
  background: rgba(20, 110, 104, 0.08);
}

.pin-keypad__dot {
  width: 16px;
  height: 16px;
  border-radius: 999px;
  background: var(--kiosk-panel);
}

.pin-keypad__meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 14px;
  text-align: center;
}

.pin-keypad__attempts,
.pin-keypad__helper,
.pin-keypad__slots {
  font-size: 0.84rem;
  font-weight: 800;
}

.pin-keypad__attempts {
  color: var(--kiosk-text-muted);
}

.pin-keypad__helper {
  color: var(--kiosk-text);
}

.pin-keypad__slots {
  color: var(--kiosk-text-subtle);
}

.pin-keypad__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.pin-keypad__key {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 92px;
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 24px;
  background: linear-gradient(180deg, rgba(255, 251, 244, 0.98) 0%, rgba(243, 235, 224, 0.94) 100%);
  color: var(--kiosk-text);
  box-shadow: var(--kiosk-shadow-soft);
  cursor: pointer;
  transition: transform 0.12s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}

.pin-keypad__key:hover:not(:disabled) {
  transform: translateY(-2px);
  border-color: rgba(20, 110, 104, 0.28);
  box-shadow: 0 16px 28px rgba(24, 23, 19, 0.12);
}

.pin-keypad__key:active:not(:disabled) {
  transform: scale(0.97);
}

.pin-keypad__key:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pin-keypad__key--action {
  background: rgba(255, 250, 244, 0.72);
}

.pin-keypad__key--submit {
  border-color: rgba(20, 110, 104, 0.22);
  background: linear-gradient(135deg, var(--kiosk-panel) 0%, var(--kiosk-panel-deep) 100%);
  color: #fff9ef;
}

.pin-keypad__digit {
  font-family: var(--kiosk-display-font);
  font-size: 2.2rem;
  line-height: 0.9;
}

.pin-keypad__submit-copy {
  font-size: 0.74rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

@keyframes pin-shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-8px); }
  50% { transform: translateX(8px); }
  75% { transform: translateX(-6px); }
}

:global(html.viewport-phone) .pin-keypad,
:global(html.viewport-compact) .pin-keypad {
  width: 100%;
}

:global(html.viewport-phone) .pin-keypad__key,
:global(html.viewport-compact) .pin-keypad__key {
  min-height: 84px;
}
</style>
