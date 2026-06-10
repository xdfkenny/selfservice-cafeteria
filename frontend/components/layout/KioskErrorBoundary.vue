<template>
  <slot v-if="!hasError" />

  <section
    v-else
    class="kiosk-error-boundary kiosk-card"
    role="alert"
    aria-live="assertive"
  >
    <div class="kiosk-error-boundary__icon">
      <KioskIcon name="warning" size="xl" tone="danger" :filled="true" />
    </div>

    <div class="kiosk-error-boundary__copy">
      <span>{{ eyebrow }}</span>
      <h2>{{ title }}</h2>
      <p>{{ description }}</p>
    </div>

    <div v-if="showActions" class="kiosk-error-boundary__actions">
      <KioskButton
        v-if="retryLabel"
        variant="primary"
        size="large"
        icon="replay"
        @click="resetBoundary"
      >
        {{ retryLabel }}
      </KioskButton>

      <KioskButton
        v-if="secondaryLabel"
        variant="secondary"
        size="large"
        :icon="secondaryIcon"
        @click="emit('secondary')"
      >
        {{ secondaryLabel }}
      </KioskButton>

      <KioskButton
        v-if="staffLabel"
        variant="ghost"
        size="large"
        icon="support_agent"
        @click="emit('staffHelp')"
      >
        {{ staffLabel }}
      </KioskButton>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onErrorCaptured, ref, watch } from 'vue'

const props = withDefaults(defineProps<{
  eyebrow?: string
  title: string
  description: string
  retryLabel?: string
  secondaryLabel?: string
  secondaryIcon?: string
  staffLabel?: string
  resetKey?: string | number | boolean
}>(), {
  eyebrow: '',
  retryLabel: '',
  secondaryLabel: '',
  secondaryIcon: 'arrow_back',
  staffLabel: '',
  resetKey: 0,
})

const emit = defineEmits<{
  reset: []
  secondary: []
  staffHelp: []
  captured: [payload: { error: unknown; info: string }]
}>()

const hasError = ref(false)

const showActions = computed(() => Boolean(props.retryLabel || props.secondaryLabel || props.staffLabel))

watch(() => props.resetKey, () => {
  hasError.value = false
})

onErrorCaptured((error, _instance, info) => {
  hasError.value = true
  emit('captured', { error, info })

  if (import.meta.dev) {
    console.error('[KioskErrorBoundary]', info, error)
  }

  return false
})

function resetBoundary() {
  hasError.value = false
  emit('reset')
}
</script>

<style scoped>
.kiosk-error-boundary {
  display: flex;
  width: min(680px, 100%);
  flex-direction: column;
  align-items: center;
  gap: 18px;
  margin: auto;
  padding: 34px;
  text-align: center;
}

.kiosk-error-boundary__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 112px;
  height: 112px;
  border-radius: 999px;
  background: rgba(213, 0, 0, 0.1);
  color: var(--kiosk-danger);
}

.kiosk-error-boundary__copy {
  display: grid;
  gap: 10px;
  max-width: 42rem;
}

.kiosk-error-boundary__copy span {
  color: var(--kiosk-text-muted);
  font-size: 0.88rem;
  font-weight: 900;
}

.kiosk-error-boundary__copy h2 {
  margin: 0;
  color: var(--kiosk-text);
  font-family: var(--kiosk-display-font);
  font-size: clamp(2.2rem, 4vw, 3.6rem);
  font-weight: 900;
  line-height: 0.92;
  text-transform: uppercase;
  text-wrap: balance;
}

.kiosk-error-boundary__copy p {
  margin: 0;
  color: var(--kiosk-text-muted);
  font-size: 1.02rem;
  font-weight: 750;
  line-height: 1.5;
}

.kiosk-error-boundary__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}

html.layout-stack .kiosk-error-boundary,
html.viewport-phone .kiosk-error-boundary,
html.viewport-compact .kiosk-error-boundary {
  min-height: calc(100dvh - 180px);
  padding: 24px;
}

html.layout-stack .kiosk-error-boundary__actions,
html.viewport-phone .kiosk-error-boundary__actions,
html.viewport-compact .kiosk-error-boundary__actions {
  width: 100%;
}
</style>
