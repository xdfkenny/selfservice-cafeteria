<script setup lang="ts">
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
    <KioskIcon v-if="active" class="check-icon" name="check_circle" size="sm" tone="lime" :filled="true" />
  </button>
</template>

<style scoped>
.language-option {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  min-height: 138px;
  padding: 18px 16px;
  border: 1px solid rgba(209, 197, 180, 0.9);
  border-radius: 24px;
  background: rgba(255, 251, 244, 0.96);
  color: var(--kiosk-text);
  cursor: pointer;
  transition: background var(--duration-fast) var(--ease-spring), box-shadow var(--duration-fast) var(--ease-spring), transform var(--duration-fast) var(--ease-spring), border-color var(--duration-fast) var(--ease-spring);
  box-shadow: 0 10px 28px rgba(24, 23, 19, 0.05);
}

.language-option:hover,
.language-option:focus-visible {
  background: #fff;
  border-color: rgba(20, 110, 104, 0.26);
  transform: translateY(-2px);
}

.language-option:focus-visible {
  outline: 3px solid rgba(183, 255, 69, 0.34);
  outline-offset: 4px;
}

.language-option.active {
  background: rgba(20, 110, 104, 0.92);
  border-color: rgba(183, 255, 69, 0.42);
  box-shadow: 0 0 0 3px rgba(183, 255, 69, 0.16), 0 14px 32px rgba(16, 63, 60, 0.2);
}

.language-name {
  font-size: 1rem;
  font-weight: 800;
  color: var(--kiosk-text);
}

.language-option.active .language-name {
  color: #fef8ef;
}

.check-icon {
  position: absolute;
  top: 10px;
  right: 10px;
}
</style>
