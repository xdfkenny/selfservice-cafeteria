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
    <el-icon
      class="allergen-alert__icon"
      :size="compact ? 20 : 28"
    >
      <WarningFilled v-if="hasMatches" />
      <InfoFilled v-else />
    </el-icon>
    <div class="allergen-alert__content">
      <p v-if="hasMatches" class="allergen-alert__title">
        {{ t('product.allergens.warning') }}
      </p>
      <p v-else class="allergen-alert__title">
        {{ t('product.allergens.title') }}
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
    <el-icon class="allergen-alert__icon" :size="compact ? 20 : 28">
      <CircleCheck />
    </el-icon>
    <span class="allergen-alert__none-text">{{ t('product.allergens.title') }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { WarningFilled, InfoFilled, CircleCheck } from '@element-plus/icons-vue'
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

const matches = computed(() => {
  const userSet = new Set(props.userAllergies.map(a => a.toLowerCase()))
  return props.allergens.filter(a => userSet.has(a.toLowerCase()))
})

const hasMatches = computed(() => matches.value.length > 0)

function isMatch(allergen: string): boolean {
  const userSet = new Set(props.userAllergies.map(a => a.toLowerCase()))
  return userSet.has(allergen.toLowerCase())
}
</script>

<style scoped>
.allergen-alert {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  border-radius: 12px;
  background: var(--el-fill-color-light, #f7fafc);
  border: 1px solid var(--el-border-color-light, #e2e8f0);
  transition: background 0.2s ease, border-color 0.2s ease;
  min-height: 56px;
}

.allergen-alert--warning {
  background: var(--el-color-danger-light-9, #fff5f5);
  border-color: var(--el-color-danger-light-5, #feb2b2);
}

.allergen-alert--info {
  background: var(--el-color-primary-light-9, #ebf4ff);
  border-color: var(--el-color-primary-light-7, #a0b8e8);
}

.allergen-alert--compact {
  padding: 10px 14px;
  gap: 8px;
  min-height: 44px;
}

.allergen-alert--none {
  background: var(--el-color-success-light-9, #f0fff4);
  border-color: var(--el-color-success-light-5, #9ae6b4);
  align-items: center;
}

.allergen-alert__icon {
  flex-shrink: 0;
  margin-top: 2px;
}

.allergen-alert--warning .allergen-alert__icon {
  color: var(--el-color-danger, #e53e3e);
}

.allergen-alert--info .allergen-alert__icon {
  color: var(--el-color-primary, #1a365d);
}

.allergen-alert--none .allergen-alert__icon {
  color: var(--el-color-success, #48bb78);
}

.allergen-alert__content {
  flex: 1;
  min-width: 0;
}

.allergen-alert__title {
  font-weight: 700;
  font-size: 16px;
  margin: 0 0 6px;
  color: var(--el-text-color-primary, #2d3748);
}

.allergen-alert--compact .allergen-alert__title {
  font-size: 14px;
  margin-bottom: 4px;
}

.allergen-alert--warning .allergen-alert__title {
  color: var(--el-color-danger, #e53e3e);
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
  border-radius: 20px;
  font-size: 14px;
  font-weight: 500;
  background: var(--el-fill-color, #edf2f7);
  color: var(--el-text-color-regular, #4a5568);
  border: 1px solid var(--el-border-color-light, #e2e8f0);
}

.allergen-alert--warning .allergen-alert__item--match {
  background: var(--el-color-danger-light-8, #ffe5e5);
  color: var(--el-color-danger, #e53e3e);
  border-color: var(--el-color-danger-light-5, #feb2b2);
  font-weight: 700;
}

.allergen-alert__none-text {
  font-size: 15px;
  font-weight: 500;
  color: var(--el-text-color-regular, #4a5568);
}
</style>
