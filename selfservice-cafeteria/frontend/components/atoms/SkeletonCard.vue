<template>
  <div class="skeleton-card">
    <el-skeleton :rows="rows" animated>
      <template #template>
        <div class="space-y-4">
          <el-skeleton-item
            variant="image"
            class="w-full rounded-xl"
            :style="{ height: imageHeight }"
          />
          <div class="space-y-2 px-2">
            <el-skeleton-item variant="h3" class="w-3/4" />
            <el-skeleton-item variant="text" class="w-1/2" />
            <el-skeleton-item variant="text" class="w-1/4" />
          </div>
        </div>
      </template>
    </el-skeleton>
  </div>
</template>

<script setup lang="ts">
interface Props {
  rows?: number
  imageHeight?: string
}

const props = withDefaults(defineProps<Props>(), {
  rows: 3,
  imageHeight: '200px'
})
</script>

<style scoped>
.skeleton-card :deep(.el-skeleton__item) {
  border-radius: 0.75rem;
}
</style>
