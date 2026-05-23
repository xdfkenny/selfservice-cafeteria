<script setup lang="ts">
import { Check } from '@element-plus/icons-vue'

const props = withDefaults(defineProps<{
  language: { code: string; flag: string; nativeName: string }
  active?: boolean
}>(), {
  active: false,
})

const emit = defineEmits<{
  select: []
}>()
</script>

<template>
  <button
    type="button"
    :class="['language-option', { active }]"
    @click="emit('select')"
  >
    <FlagIcon :country-code="language.flag" :size="48" />
    <span class="language-name">{{ language.nativeName }}</span>
    <el-icon v-if="active" class="check-icon" color="#48bb78" size="20">
      <Check />
    </el-icon>
  </button>
</template>

<style scoped>
.language-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  min-height: 132px;
  padding: 18px 16px;
  border: none;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.08);
  cursor: pointer;
  transition: background 0.2s ease, box-shadow 0.2s ease, transform 0.16s ease;
  user-select: none;
  -webkit-user-select: none;
  position: relative;
}

.language-option:hover,
.language-option:focus-visible {
  background: rgba(255, 255, 255, 0.15);
  transform: translateY(-2px);
}

.language-option:focus-visible {
  outline: 3px solid rgba(255, 255, 255, 0.9);
  outline-offset: 4px;
}

.language-option.active {
  background: rgba(255, 255, 255, 0.2);
  box-shadow: 0 0 0 3px #fff;
}

.language-name {
  font-size: 1rem;
  font-weight: 600;
  color: #fff;
}

.check-icon {
  position: absolute;
  top: 4px;
  right: 4px;
}
</style>
