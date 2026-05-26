<template>
  <div
    v-if="allergens.length > 0"
    class="allergen-alert"
    :class="{
      'allergen-alert--warning': hasMatches,
      'allergen-alert--info': !hasMatches,
      'allergen-alert--compact': compact,
    }"
    role="alert"
    :aria-live="hasMatches ? 'assertive' : 'polite'"
  >
    <KioskIcon
      class="allergen-alert__icon"
      :size="compact ? 'sm' : 'md'"
      :name="hasMatches ? 'warning' : 'info'"
      :tone="hasMatches ? 'danger' : 'primary'"
      :filled="true"
    />
    <div class="allergen-alert__content">
      <p class="allergen-alert__title">
        {{ hasMatches ? t('product.allergens.warning') : t('product.allergens.title') }}
      </p>
      <div class="allergen-alert__list">
        <span
          v-for="allergen in allergens"
          :key="allergen"
          class="allergen-alert__item"
          :class="{ 'allergen-alert__item--match': isMatch(allergen) }"
        >
          {{ allergen }}
        </span>
      </div>
    </div>
  </div>
  <div v-else class="allergen-alert allergen-alert--none">
    <KioskIcon class="allergen-alert__icon" :size="compact ? 'sm' : 'md'" name="check_circle" tone="success" :filled="true" />
    <span class="allergen-alert__none-text">{{ t('product.allergens.title') }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '#imports'

const { t } = useI18n()

const props = withDefaults(defineProps<{
  allergens: string[]
  userAllergies: string[]
  compact?: boolean
}>(), {
  allergens: () => [],
  userAllergies: () => [],
  compact: false,
})

const userAllergySet = computed(() => new Set(props.userAllergies.map(allergy => allergy.toLowerCase())))
const hasMatches = computed(() => props.allergens.some(allergen => userAllergySet.value.has(allergen.toLowerCase())))

function isMatch(allergen: string): boolean {
  return userAllergySet.value.has(allergen.toLowerCase())
}
</script>

<style scoped>
.allergen-alert {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  min-height: 56px;
  padding: 16px;
  border: 1px solid rgba(209, 197, 180, 0.84);
  border-radius: 18px;
  background: rgba(255, 250, 244, 0.84);
}

.allergen-alert--warning {
  background: rgba(216, 85, 64, 0.1);
  border-color: rgba(216, 85, 64, 0.22);
}

.allergen-alert--info {
  background: rgba(20, 110, 104, 0.08);
  border-color: rgba(20, 110, 104, 0.18);
}

.allergen-alert--compact {
  min-height: 44px;
  padding: 10px 14px;
  gap: 8px;
}

.allergen-alert--none {
  align-items: center;
  background: rgba(45, 159, 99, 0.1);
  border-color: rgba(45, 159, 99, 0.2);
}

.allergen-alert__icon {
  flex-shrink: 0;
  margin-top: 2px;
}

.allergen-alert__content {
  flex: 1;
  min-width: 0;
}

.allergen-alert__title {
  margin: 0 0 6px;
  font-size: 0.95rem;
  font-weight: 800;
  color: var(--kiosk-text);
}

.allergen-alert--compact .allergen-alert__title {
  margin-bottom: 4px;
  font-size: 0.86rem;
}

.allergen-alert__list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.allergen-alert__item {
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  border: 1px solid rgba(209, 197, 180, 0.8);
  border-radius: 999px;
  background: rgba(255, 251, 244, 0.8);
  color: var(--kiosk-text-muted);
  font-size: 0.78rem;
  font-weight: 700;
}

.allergen-alert__item--match {
  background: rgba(216, 85, 64, 0.18);
  border-color: rgba(216, 85, 64, 0.3);
  color: var(--kiosk-danger);
}

.allergen-alert__none-text {
  font-size: 0.88rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
}
</style>
