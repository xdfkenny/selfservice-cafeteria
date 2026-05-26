<script setup lang="ts">
import { computed } from 'vue'
import { CATEGORY_PRESENTATION, CATEGORY_TRANSLATION_KEYS } from '~/constants/kioskPresentation'
import { useI18n } from '#imports'

const props = withDefaults(defineProps<{
  categories?: string[]
  active?: string
}>(), {
  categories: () => [],
  active: '',
})

const emit = defineEmits<{
  change: [category: string]
}>()

const { t } = useI18n()

const normalizedCategories = computed(() => {
  return props.categories.length > 0 ? props.categories : ['all']
})

function getLabel(category: string): string {
  return t(CATEGORY_TRANSLATION_KEYS[category] || 'menu.categories.all')
}

function getPresentation(category: string) {
  return CATEGORY_PRESENTATION[category] || CATEGORY_PRESENTATION.all
}
</script>

<template>
  <div class="category-nav" role="tablist" :aria-label="t('menu.categories.all')">
    <button
      v-for="category in normalizedCategories"
      :key="category"
      type="button"
      :class="['category-tile', { 'category-tile--active': category === active }]"
      :style="{
        '--category-accent': getPresentation(category).accent,
        '--category-panel': getPresentation(category).panel,
      }"
      role="tab"
      :aria-selected="category === active"
      @click="emit('change', category)"
    >
      <span class="category-tile__icon-wrap">
        <KioskIcon
          :name="getPresentation(category).icon"
          size="md"
          :tone="getPresentation(category).tone"
          :filled="Boolean(getPresentation(category).filled || category === active)"
          :weight="category === active ? 700 : 600"
        />
      </span>
      <span class="category-tile__label">{{ getLabel(category) }}</span>
      <span v-if="category === active" class="category-tile__pulse" />
    </button>
  </div>
</template>

<style scoped>
.category-nav {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(128px, 1fr);
  gap: 12px;
  overflow-x: auto;
  padding: 6px 2px 12px;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.category-nav::-webkit-scrollbar {
  display: none;
}

.category-tile {
  position: relative;
  display: grid;
  grid-template-columns: 46px minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  min-height: 82px;
  padding: 14px 18px;
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 24px;
  background: linear-gradient(180deg, rgba(255, 251, 244, 0.98) 0%, var(--category-panel) 100%);
  color: var(--kiosk-text);
  box-shadow: var(--kiosk-shadow-soft);
  cursor: pointer;
  transition: transform 0.16s ease, border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
  text-align: left;
}

.category-tile:hover,
.category-tile:focus-visible {
  border-color: color-mix(in srgb, var(--category-accent) 42%, white);
  box-shadow: 0 16px 30px rgba(24, 23, 19, 0.12);
  transform: translateY(-2px);
}

.category-tile--active {
  border-color: color-mix(in srgb, var(--category-accent) 72%, white);
  background:
    linear-gradient(150deg, color-mix(in srgb, var(--category-accent) 22%, white) 0%, var(--category-panel) 100%);
  box-shadow: 0 18px 34px rgba(24, 23, 19, 0.14);
}

.category-tile__icon-wrap {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.72);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.42);
}

.category-tile--active .category-tile__icon-wrap {
  background: rgba(255, 255, 255, 0.9);
}

.category-tile__label {
  font-family: var(--kiosk-display-font);
  font-size: 1.16rem;
  line-height: 0.96;
  text-transform: uppercase;
  letter-spacing: 0.02em;
}

.category-tile__pulse {
  position: absolute;
  right: 14px;
  top: 14px;
  width: 10px;
  height: 10px;
  border-radius: 999px;
  background: var(--category-accent);
  box-shadow: 0 0 0 8px color-mix(in srgb, var(--category-accent) 18%, transparent);
}

:global(html.viewport-phone) .category-nav,
:global(html.viewport-compact) .category-nav {
  grid-auto-columns: minmax(142px, 1fr);
}

:global(html.viewport-phone) .category-tile,
:global(html.viewport-compact) .category-tile {
  min-height: 74px;
  padding: 12px 14px;
  border-radius: 20px;
}
</style>
