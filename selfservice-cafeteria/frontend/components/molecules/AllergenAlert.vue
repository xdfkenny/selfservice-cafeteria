<template>
  <el-alert
    :title="$t('allergenWarning')"
    type="error"
    :closable="false"
    class="allergen-alert mb-6"
    show-icon
  >
    <template #default>
      <p class="text-lg font-medium">
        {{ $t('contains') }}: {{ allergens.join(', ') }}
      </p>
    </template>
  </el-alert>
</template>

<script setup lang="ts">
defineProps<{
  allergens: string[]
}>()
</script>

<style scoped>
.allergen-alert :deep(.el-alert__title) {
  font-size: 1.125rem;
  font-weight: 700;
}
</style>
