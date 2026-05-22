<script setup lang="ts">
import { Check } from '@element-plus/icons-vue'

const props = withDefaults(defineProps<{
  language: { code: string; flag: string; nativeName: string }
  active?: boolean
}>(), {
  active: false,
})
</script>

<template>
  <div
    :class="['language-option', { active }]"
    role="button"
    tabindex="0"
  >
    <FlagIcon :code="language.flag" size="lg" />
    <span class="language-name">{{ language.nativeName }}</span>
    <el-icon v-if="active" class="check-icon" color="#48bb78" size="20">
      <Check />
    </el-icon>
  </div>
</template>

<style scoped>
.language-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 16px 24px;
  border-radius: 16px;
  cursor: pointer;
  transition: background 0.2s ease, box-shadow 0.2s ease;
  user-select: none;
  -webkit-user-select: none;
  position: relative;
}

.language-option:hover {
  background: rgba(255, 255, 255, 0.15);
}

.language-option.active {
  background: rgba(255, 255, 255, 0.2);
  box-shadow: 0 0 0 2px #fff;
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
