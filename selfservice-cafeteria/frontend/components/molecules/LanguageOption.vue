<template>
  <el-button
    size="large"
    class="language-option h-auto py-8 px-12 text-3xl font-bold"
    :class="{ 'is-active': active }"
    @click="$emit('select')"
  >
    <span class="fi mr-4 text-4xl" :class="`fi-${flag}`" />
    <span>{{ name }}</span>
  </el-button>
</template>

<script setup lang="ts">
defineProps<{
  code: string
  name: string
  flag: string
  active?: boolean
}>()

defineEmits<{
  select: []
}>()
</script>

<style scoped>
.language-option {
  min-height: 120px;
}
.language-option.is-active {
  border-color: var(--el-color-primary);
  background-color: var(--el-color-primary-light-9);
}
</style>
