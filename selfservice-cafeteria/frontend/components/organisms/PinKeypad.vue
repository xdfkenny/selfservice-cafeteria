<template>
  <div class="pin-keypad flex flex-col items-center gap-6 p-8">
    <div class="pin-display flex gap-3 mb-4" :class="{ shake: isShaking }">
      <div
        v-for="i in 6"
        :key="i"
        class="pin-digit w-12 h-12 rounded-full border-4 flex items-center justify-center transition-all duration-300"
        :class="{
          'border-primary bg-primary': i <= pin.length && !isSuccess && !isError,
          'border-success bg-success': isSuccess,
          'border-danger bg-danger': isError,
          'border-gray-300 bg-transparent': i > pin.length && !isSuccess && !isError
        }"
      >
        <div
          class="w-3 h-3 rounded-full"
          :class="{
            'bg-white': i <= pin.length || isSuccess || isError,
            'bg-transparent': i > pin.length && !isSuccess && !isError
          }"
        />
      </div>
    </div>

    <p v-if="authStore.isLocked" class="text-danger text-lg font-bold">
      {{ $t('accountLocked') }}
    </p>
    <p v-else-if="attemptsLeft < 3" class="text-warning text-sm">
      {{ $t('attemptsLeft', { count: attemptsLeft }) }}
    </p>

    <div class="keypad-grid grid grid-cols-3 gap-4">
      <el-button
        v-for="num in ['1','2','3','4','5','6','7','8','9']"
        :key="num"
        size="large"
        class="keypad-btn w-20 h-20 text-2xl font-bold"
        :disabled="authStore.isLocked"
        @click="appendDigit(num)"
      >
        {{ num }}
      </el-button>

      <el-button
        size="large"
        class="keypad-btn w-20 h-20 text-xl font-bold"
        :disabled="authStore.isLocked"
        @click="clearPin"
      >
        C
      </el-button>

      <el-button
        size="large"
        class="keypad-btn w-20 h-20 text-2xl font-bold"
        :disabled="authStore.isLocked"
        @click="appendDigit('0')"
      >
        0
      </el-button>

      <el-button
        size="large"
        class="keypad-btn w-20 h-20 text-xl font-bold"
        :disabled="authStore.isLocked || pin.length === 0"
        @click="backspace"
      >
        ⌫
      </el-button>
    </div>

    <el-button
      type="primary"
      size="large"
      class="w-full max-w-xs mt-4"
      :disabled="pin.length < 4 || authStore.isLocked"
      :loading="isVerifying"
      @click="submitPin"
    >
      {{ $t('verify') }}
    </el-button>
  </div>
</template>

<script setup lang="ts">
const authStore = useAuthStore()
const uiStore = useUiStore()
const { t } = useI18n()

const emit = defineEmits<{
  verified: []
}>()

const pin = ref('')
const isVerifying = ref(false)
const isSuccess = ref(false)
const isError = ref(false)
const isShaking = ref(false)

const attemptsLeft = computed(() => Math.max(0, 3 - authStore.pinAttempts))

watch(() => authStore.isLocked, (locked) => {
  if (locked) {
    uiStore.showToast(t('accountLockedCallStaff'), 'error')
  }
})

function appendDigit(digit: string) {
  if (pin.value.length < 6 && !authStore.isLocked) {
    pin.value += digit
    isError.value = false
  }
}

function backspace() {
  if (!authStore.isLocked) {
    pin.value = pin.value.slice(0, -1)
    isError.value = false
  }
}

function clearPin() {
  if (!authStore.isLocked) {
    pin.value = ''
    isError.value = false
    isSuccess.value = false
  }
}

async function submitPin() {
  if (pin.value.length < 4 || authStore.isLocked) return

  isVerifying.value = true
  isError.value = false
  isSuccess.value = false

  try {
    const valid = await authStore.verifyPin(pin.value)
    if (valid) {
      isSuccess.value = true
      uiStore.showToast(t('pinVerified'), 'success')
      emit('verified')
    } else {
      triggerError()
    }
  } catch {
    triggerError()
  } finally {
    isVerifying.value = false
  }
}

function triggerError() {
  isError.value = true
  isShaking.value = true
  uiStore.showToast(t('invalidPin'), 'error')
  setTimeout(() => {
    isShaking.value = false
    pin.value = ''
    isError.value = false
  }, 600)
}
</script>

<style scoped>
.shake {
  animation: shake 0.5s ease-in-out;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-10px); }
  40% { transform: translateX(10px); }
  60% { transform: translateX(-10px); }
  80% { transform: translateX(10px); }
}

.keypad-btn {
  min-width: 80px;
  min-height: 80px;
}

.pin-digit {
  transition: all 0.3s ease;
}
</style>
