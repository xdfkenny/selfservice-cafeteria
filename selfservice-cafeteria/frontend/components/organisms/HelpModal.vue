<template>
  <el-dialog
    v-model="visible"
    :title="$t('help')"
    width="500px"
    :show-close="true"
    :close-on-click-modal="true"
    class="help-modal"
    @close="close"
  >
    <div class="help-content space-y-6">
      <div class="call-staff-section text-center">
        <el-button
          type="warning"
          size="large"
          class="w-full text-xl py-6 h-auto"
          @click="callStaff"
        >
          <span class="mr-2">🔔</span>{{ $t('callStaff') }}
        </el-button>
      </div>

      <div class="accessibility-section">
        <h3 class="text-lg font-bold mb-3">{{ $t('accessibility') }}</h3>
        <div class="space-y-3">
          <div
            class="accessibility-toggle flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all"
            :class="uiStore.highContrast ? 'border-primary bg-primary/10' : 'border-border'"
            @click="uiStore.toggleHighContrast"
          >
            <div class="flex items-center gap-3">
              <span class="text-2xl">👁️</span>
              <div>
                <p class="font-bold">{{ $t('highContrast') }}</p>
                <p class="text-sm text-text/60">{{ $t('highContrastDesc') }}</p>
              </div>
            </div>
            <el-switch :model-value="uiStore.highContrast" />
          </div>

          <div
            class="accessibility-toggle flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all"
            :class="uiStore.largeText ? 'border-primary bg-primary/10' : 'border-border'"
            @click="uiStore.toggleLargeText"
          >
            <div class="flex items-center gap-3">
              <span class="text-2xl">🔠</span>
              <div>
                <p class="font-bold">{{ $t('largeText') }}</p>
                <p class="text-sm text-text/60">{{ $t('largeTextDesc') }}</p>
              </div>
            </div>
            <el-switch :model-value="uiStore.largeText" />
          </div>

          <div
            class="accessibility-toggle flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all"
            :class="voiceFeedback ? 'border-primary bg-primary/10' : 'border-border'"
            @click="toggleVoiceFeedback"
          >
            <div class="flex items-center gap-3">
              <span class="text-2xl">🔊</span>
              <div>
                <p class="font-bold">{{ $t('voiceFeedback') }}</p>
                <p class="text-sm text-text/60">{{ $t('voiceFeedbackDesc') }}</p>
              </div>
            </div>
            <el-switch v-model="voiceFeedback" />
          </div>
        </div>
      </div>

      <div class="emergency-section">
        <h3 class="text-lg font-bold mb-3">{{ $t('emergencyContacts') }}</h3>
        <div class="space-y-2">
          <div class="flex items-center justify-between p-3 bg-danger/10 rounded-lg">
            <span>{{ $t('cafeteriaManager') }}</span>
            <el-tag type="danger">+1-234-567-8900</el-tag>
          </div>
          <div class="flex items-center justify-between p-3 bg-danger/10 rounded-lg">
            <span>{{ $t('security') }}</span>
            <el-tag type="danger">+1-234-567-8901</el-tag>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <el-button size="large" @click="close">
        {{ $t('close') }}
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
const props = defineProps<{
  modelValue: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const uiStore = useUiStore()
const kioskStore = useKioskStore()

const voiceFeedback = ref(false)

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

function callStaff() {
  uiStore.showToast('Staff has been notified', 'success')
  kioskStore.toggleHelp()
  close()
}

function toggleVoiceFeedback() {
  voiceFeedback.value = !voiceFeedback.value
  uiStore.showToast(voiceFeedback.value ? 'Voice feedback enabled' : 'Voice feedback disabled', 'info')
}

function close() {
  visible.value = false
}
</script>

<style scoped>
.help-modal :deep(.el-dialog__body) {
  padding-top: 10px;
}

.accessibility-toggle:hover {
  border-color: var(--el-color-primary);
}
</style>
