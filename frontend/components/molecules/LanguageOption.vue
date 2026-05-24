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
  min-height: 124px;
  padding: 18px 16px;
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.92);
  color: var(--kiosk-text);
  cursor: pointer;
  transition: background 0.2s ease, box-shadow 0.2s ease, transform 0.16s ease, border-color 0.2s ease;
  user-select: none;
  -webkit-user-select: none;
  position: relative;
  box-shadow: 0 10px 28px rgba(15, 23, 42, 0.05);
}

.language-option:hover,
.language-option:focus-visible {
  background: #fff;
  border-color: rgba(22, 119, 255, 0.26);
  transform: translateY(-2px);
}

.language-option:focus-visible {
  outline: 3px solid rgba(22, 119, 255, 0.28);
  outline-offset: 4px;
}

.language-option.active {
  background: rgba(232, 241, 255, 0.95);
  border-color: rgba(22, 119, 255, 0.42);
  box-shadow: 0 0 0 3px rgba(22, 119, 255, 0.12), 0 14px 32px rgba(22, 119, 255, 0.12);
}

.language-name {
  font-size: 1rem;
  font-weight: 600;
  color: var(--kiosk-text);
}

.check-icon {
  position: absolute;
  top: 10px;
  right: 10px;
}
</style>
