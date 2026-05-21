<template>
  <div class="nutritional-row flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
    <div class="flex items-center gap-3">
      <el-icon :size="20" class="text-primary">
        <component :is="icon" />
      </el-icon>
      <span class="text-lg font-medium">{{ $t(label) }}</span>
    </div>
    <span class="text-xl font-bold">
      {{ value }}<span class="text-sm text-gray-500 ml-1">{{ unit }}</span>
    </span>
  </div>
</template>

<script setup lang="ts">
import { Food, Sugar, Bowl, KnifeFork, FirstAidKit, IceCream } from '@element-plus/icons-vue'

const props = defineProps<{
  label: string
  value: number
  unit: string
}>()

const icon = computed(() => {
  switch (props.label.toLowerCase()) {
    case 'calories': return Food
    case 'protein': return Bowl
    case 'carbs': return IceCream
    case 'fat': return KnifeFork
    case 'sodium': return FirstAidKit
    case 'sugar': return Sugar
    default: return Food
  }
})
</script>
