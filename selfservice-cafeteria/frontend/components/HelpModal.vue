<template>
  <div class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-8">
    <div class="bg-surface rounded-3xl p-8 max-w-lg w-full shadow-2xl">
      <div class="text-center mb-6">
        <div class="text-6xl mb-4">🆘</div>
        <h2 class="text-3xl font-bold text-primary">{{ $t('help') }}</h2>
      </div>

      <div class="space-y-4 mb-8">
        <button
          @click="callStaff"
          class="w-full bg-secondary hover:bg-orange-500 text-white text-xl font-bold py-4 rounded-xl transition-all touch-target"
        >
          🔔 {{ $t('callStaff') }}
        </button>

        <button
          @click="showAccessibility = true"
          class="w-full bg-primary hover:bg-primary/90 text-white text-xl font-bold py-4 rounded-xl transition-all touch-target"
        >
          ♿ {{ $t('accessibility') }}
        </button>
      </div>

      <div v-if="showAccessibility" class="bg-surface rounded-xl p-6 mb-6">
        <div class="space-y-3">
          <button
            @click="uiStore.toggleHighContrast"
            class="w-full flex items-center justify-between py-3 px-4 rounded-xl border-2 transition-all touch-target"
            :class="uiStore.highContrast ? 'bg-primary text-white border-primary' : 'bg-surface border-border'"
          >
            <span>{{ $t('highContrast') }}</span>
            <span>{{ uiStore.highContrast ? '✅' : '⬜' }}</span>
          </button>

          <button
            @click="uiStore.toggleLargeText"
            class="w-full flex items-center justify-between py-3 px-4 rounded-xl border-2 transition-all touch-target"
            :class="uiStore.largeText ? 'bg-primary text-white border-primary' : 'bg-surface border-border'"
          >
            <span>{{ $t('largeText') }}</span>
            <span>{{ uiStore.largeText ? '✅' : '⬜' }}</span>
          </button>
        </div>
      </div>

      <button
        @click="$emit('close')"
        class="w-full bg-surface hover:bg-background text-text text-xl font-bold py-4 rounded-xl transition-all touch-target"
      >
        {{ $t('close') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
const uiStore = useUiStore()
const { t } = useI18n()
const showAccessibility = ref(false)

function callStaff() {
  uiStore.showToast('staffNotified', 'success')
}

defineEmits<{
  close: []
}>()
</script>
