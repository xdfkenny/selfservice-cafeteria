<template>
  <el-alert
    v-if="allergens.length > 0"
    :type="hasMatches ? 'warning' : 'info'"
    :title="hasMatches ? t('product.allergens.warning') : t('product.allergens.title')"
    show-icon
    :closable="false"
    class="allergen-alert"
    :class="{ 'allergen-alert--compact': compact }"
  >
    <template #default>
      <div class="allergen-alert__list">
        <el-tag
          v-for="allergen in allergens"
          :key="allergen"
          :type="isMatch(allergen) ? 'danger' : 'info'"
          size="small"
          class="allergen-alert__tag"
          :class="{ 'allergen-alert__tag--match': isMatch(allergen) }"
        >
          {{ allergen }}
        </el-tag>
      </div>
    </template>
  </el-alert>
  <el-alert
    v-else
    type="success"
    :title="t('product.allergens.title')"
    show-icon
    :closable="false"
    class="allergen-alert"
  />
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
  margin-bottom: 0;
}

.allergen-alert--compact :deep(.el-alert__content) {
  gap: 4px;
}

.allergen-alert__list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.allergen-alert__tag {
  border-radius: 999px;
  font-weight: 700;
}
</style>
