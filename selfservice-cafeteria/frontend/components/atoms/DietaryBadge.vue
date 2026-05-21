<template>
  <el-tag
    :type="tagType"
    size="large"
    effect="light"
    round
    class="dietary-badge text-base font-bold px-4 py-2 min-h-[40px] flex items-center"
    :class="customClass"
  >
    <el-icon v-if="icon" class="mr-1">
      <component :is="icon" />
    </el-icon>
    {{ $t(`dietary.${tag}`) }}
  </el-tag>
</template>

<script setup lang="ts">
import { Food, FirstAidKit, Sugar, KnifeFork, Bowl, IceCream } from '@element-plus/icons-vue'

interface Props {
  tag: string
  customClass?: string
}

const props = withDefaults(defineProps<Props>(), {
  customClass: ''
})

const tagType = computed(() => {
  switch (props.tag.toLowerCase()) {
    case 'vegetarian': return 'success'
    case 'vegan': return 'success'
    case 'gluten-free': return 'warning'
    case 'halal': return 'primary'
    case 'kosher': return 'info'
    case 'low-sodium': return 'info'
    case 'low-sugar': return 'warning'
    default: return 'info'
  }
})

const icon = computed(() => {
  switch (props.tag.toLowerCase()) {
    case 'vegetarian': return Food
    case 'vegan': return Bowl
    case 'gluten-free': return FirstAidKit
    case 'halal': return KnifeFork
    case 'kosher': return KnifeFork
    case 'low-sodium': return Sugar
    case 'low-sugar': return Sugar
    default: return null
  }
})
</script>

<style scoped>
.dietary-badge :deep(.el-tag__content) {
  font-size: 1rem;
}
</style>
