<template>
  <el-tag :type="tagType" :effect="tagEffect" :size="size">
    {{ t(labelKey) }}
  </el-tag>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  getAdminOrderStatusLabelKey,
  getAdminOrderStatusTagEffect,
  getAdminOrderStatusTagType,
} from '~/utils/adminOrderStatus'
import { useI18n } from '#imports'

const props = withDefaults(defineProps<{
  status: string
  size?: 'small' | 'default' | 'large'
}>(), {
  size: 'large',
})

const { t } = useI18n()

const labelKey = computed(() => getAdminOrderStatusLabelKey(props.status))
const tagType = computed(() => getAdminOrderStatusTagType(props.status))
const tagEffect = computed(() => getAdminOrderStatusTagEffect(props.status))
</script>
