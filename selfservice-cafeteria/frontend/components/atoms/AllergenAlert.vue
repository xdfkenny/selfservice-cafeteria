<template>
  <el-alert
    v-if="allergens.length > 0"
    :title="$t('allergenWarning')"
    type="error"
    :closable="false"
    show-icon
    class="allergen-alert text-base"
    :class="customClass"
  >
    <template #default>
      <div class="flex flex-wrap gap-2 mt-2">
        <span
          v-for="allergen in allergens"
          :key="allergen"
          class="inline-flex items-center gap-1 bg-red-100 text-red-800 px-3 py-1 rounded-full font-bold text-sm"
        >
          <el-icon><Warning /></el-icon>
          {{ $t(`allergens.${allergen}`) }}
        </span>
      </div>
    </template>
  </el-alert>
</template>

<script setup lang="ts">
import { Warning } from '@element-plus/icons-vue'

interface Props {
  allergens: string[]
  customClass?: string
}

const props = withDefaults(defineProps<Props>(), {
  customClass: ''
})
</script>

<style scoped>
.allergen-alert :deep(.el-alert__title) {
  font-size: 1.125rem;
  font-weight: 700;
}

.allergen-alert :deep(.el-alert__description) {
  font-size: 1rem;
}

.allergen-alert :deep(.el-alert__icon) {
  font-size: 1.5rem;
}
</style>
