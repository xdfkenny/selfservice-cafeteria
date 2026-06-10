<template>
  <section class="checkout-manual-lookup">
    <div class="checkout-manual-lookup__heading">
      <span>{{ t('auth.manual.stageIdentify') }}</span>
      <h2>{{ t('auth.manual.title') }}</h2>
      <p>{{ t('auth.manual.subtitle') }}</p>
    </div>

    <div class="checkout-manual-lookup__card kiosk-card">
      <label for="checkout-manual-user">{{ t('auth.faceScan.enterId') }}</label>
      <KioskInput
        id="checkout-manual-user"
        :model-value="modelValue"
        prefix-icon="badge"
        :placeholder="t('auth.manual.studentIdPlaceholder')"
        :maxlength="24"
        :disabled="loading"
        @update:model-value="updateModelValue"
        @keyup.enter="submitLookup"
      />
      <p v-if="error" class="checkout-manual-lookup__error" role="alert" aria-live="polite">
        {{ error }}
      </p>
    </div>

    <div class="checkout-manual-lookup__actions">
      <KioskButton
        variant="secondary"
        size="large"
        icon="arrow_back"
        :disabled="loading"
        @click="emit('back')"
      >
        {{ t('common.back') }}
      </KioskButton>
      <KioskButton
        variant="primary"
        size="xlarge"
        icon="arrow_forward"
        icon-position="trailing"
        :loading="loading"
        :disabled="!canSubmit"
        @click="submitLookup"
      >
        {{ t('auth.manual.continue') }}
      </KioskButton>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '#imports'

const props = withDefaults(defineProps<{
  modelValue: string
  error?: string
  loading?: boolean
}>(), {
  error: '',
  loading: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  submit: []
  back: []
}>()

const { t } = useI18n()

const canSubmit = computed(() => Boolean(props.modelValue.trim()) && !props.loading)

function updateModelValue(value: string | number) {
  emit('update:modelValue', String(value))
}

function submitLookup() {
  if (!canSubmit.value) return
  emit('submit')
}
</script>

<style scoped>
.checkout-manual-lookup {
  display: flex;
  min-height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 26px;
  text-align: center;
}

.checkout-manual-lookup__heading {
  max-width: 760px;
}

.checkout-manual-lookup__heading span {
  display: block;
  color: var(--kiosk-ember-strong);
  font-size: 0.78rem;
  font-weight: 1000;
  line-height: 1.1;
  text-transform: uppercase;
}

.checkout-manual-lookup__heading h2 {
  margin: 4px 0 0;
  color: var(--kiosk-text);
  font-family: var(--kiosk-display-font);
  font-size: 4.2rem;
  font-weight: 900;
  line-height: 0.88;
  text-transform: uppercase;
  text-wrap: balance;
}

.checkout-manual-lookup__heading p {
  margin: 10px 0 0;
  color: var(--kiosk-text-muted);
  font-size: 1.05rem;
  font-weight: 800;
  line-height: 1.35;
}

.checkout-manual-lookup__card {
  display: grid;
  gap: 12px;
  width: min(520px, 100%);
  padding: 22px;
  text-align: left;
}

.checkout-manual-lookup__card label {
  color: var(--kiosk-text-muted);
  font-size: 0.78rem;
  font-weight: 1000;
  text-transform: uppercase;
}

.checkout-manual-lookup__error {
  margin: 0;
  color: var(--kiosk-danger);
  font-weight: 900;
}

.checkout-manual-lookup__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}
</style>

<style>
html.layout-stack .checkout-manual-lookup__actions,
html.viewport-phone .checkout-manual-lookup__actions,
html.viewport-compact .checkout-manual-lookup__actions {
  width: min(520px, 100%);
}

html.layout-stack .checkout-manual-lookup__heading h2,
html.viewport-phone .checkout-manual-lookup__heading h2,
html.viewport-compact .checkout-manual-lookup__heading h2 {
  font-size: 2.8rem;
}
</style>
