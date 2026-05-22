export const PRODUCT_CATEGORIES = [
  'hot-meals',
  'cold-meals',
  'snacks',
  'beverages',
  'desserts',
  'specials',
] as const

export type CategoryCode = (typeof PRODUCT_CATEGORIES)[number]

export const CATEGORY_LABELS: Record<string, Record<string, string>> = {
  'hot-meals': { en: 'Hot Meals', es: 'Comidas Calientes', zh: '热餐', fr: 'Plats Chauds' },
  'cold-meals': { en: 'Cold Meals', es: 'Comidas Frías', zh: '冷餐', fr: 'Plats Froids' },
  'snacks': { en: 'Snacks', es: 'Meriendas', zh: '零食', fr: 'Collations' },
  'beverages': { en: 'Beverages', es: 'Bebidas', zh: '饮料', fr: 'Boissons' },
  'desserts': { en: 'Desserts', es: 'Postres', zh: '甜点', fr: 'Desserts' },
  'specials': { en: 'Specials', es: 'Especiales', zh: '特色', fr: 'Spéciaux' },
}
