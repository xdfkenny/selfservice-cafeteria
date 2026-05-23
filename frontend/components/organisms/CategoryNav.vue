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
  gap: 8px;
  overflow-x: auto;
  padding: 12px 16px;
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
  min-height: 56px;
  padding: 12px 22px;
  border-radius: 24px;
  border: 2px solid #e2e8f0;
  background: #fff;
  font-size: 0.9rem;
  font-weight: 600;
  color: #4a5568;
  cursor: pointer;
  transition: all 0.2s ease;
  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
}

.category-chip:hover {
  background: #f7fafc;
  border-color: #cbd5e0;
}

.category-chip.active {
  background: #1a365d;
  border-color: #1a365d;
  color: #fff;
}

.chip-underline {
  position: absolute;
  bottom: -2px;
  left: 20%;
  right: 20%;
  height: 3px;
  background: #fff;
  border-radius: 2px;
}
</style>
