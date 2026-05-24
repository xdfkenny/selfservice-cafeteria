<script setup lang="ts">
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

const { t, locale } = useI18n()

const categoryLabels: Record<string, Record<string, string>> = {
  all: { en: 'All', es: 'Todos', zh: '全部', fr: 'Tous' },
  'hot-meals': { en: 'Hot Meals', es: 'Comidas Calientes', zh: '热餐', fr: 'Plats Chauds' },
  'cold-meals': { en: 'Cold Meals', es: 'Comidas Frías', zh: '冷餐', fr: 'Plats Froids' },
  snacks: { en: 'Snacks', es: 'Meriendas', zh: '零食', fr: 'Collations' },
  beverages: { en: 'Beverages', es: 'Bebidas', zh: '饮料', fr: 'Boissons' },
  desserts: { en: 'Desserts', es: 'Postres', zh: '甜点', fr: 'Desserts' },
  specials: { en: 'Specials', es: 'Especiales', zh: '特色', fr: 'Spéciaux' },
}

function getLabel(category: string): string {
  if (categoryLabels[category]) {
    return categoryLabels[category][locale.value] || categoryLabels[category].en
  }
  return category.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}
</script>

<template>
  <div class="category-nav">
    <button
      v-for="cat in categories"
      :key="cat"
      :class="['category-chip', { active: cat === active }]"
      @click="emit('change', cat)"
    >
      {{ getLabel(cat) }}
      <div v-if="cat === active" class="chip-underline" />
    </button>
  </div>
</template>

<style scoped>
.category-nav {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  padding: 12px 4px 14px;
  scrollbar-width: none;
  -ms-overflow-style: none;
  white-space: nowrap;
}

.category-nav::-webkit-scrollbar {
  display: none;
}

.category-chip {
  position: relative;
  flex-shrink: 0;
  min-height: 52px;
  padding: 12px 22px;
  border-radius: 14px;
  border: 1px solid var(--kiosk-border);
  background: rgba(255, 255, 255, 0.82);
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
  cursor: pointer;
  transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease, transform 0.15s ease;
  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.04);
}

.category-chip:hover {
  background: #fff;
  border-color: rgba(22, 119, 255, 0.26);
  color: var(--kiosk-primary-strong);
}

.category-chip.active {
  background: var(--kiosk-primary);
  border-color: var(--kiosk-primary);
  color: #fff;
  box-shadow: 0 10px 24px rgba(22, 119, 255, 0.22);
}

.chip-underline {
  position: absolute;
  bottom: 7px;
  left: 24%;
  right: 24%;
  height: 3px;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 999px;
}
</style>
