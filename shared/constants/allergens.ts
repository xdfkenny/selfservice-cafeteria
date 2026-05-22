export const ALLERGENS = ['nuts', 'dairy', 'gluten', 'seafood', 'eggs', 'soy'] as const

export type AllergenCode = (typeof ALLERGENS)[number]

export const ALLERGEN_LABELS: Record<string, Record<string, string>> = {
  nuts: { en: 'Nuts', es: 'Nueces', zh: '坚果', fr: 'Noix' },
  dairy: { en: 'Dairy', es: 'Lácteos', zh: '乳制品', fr: 'Produits Laitiers' },
  gluten: { en: 'Gluten', es: 'Gluten', zh: '麸质', fr: 'Gluten' },
  seafood: { en: 'Seafood', es: 'Mariscos', zh: '海鲜', fr: 'Fruits de Mer' },
  eggs: { en: 'Eggs', es: 'Huevos', zh: '鸡蛋', fr: 'Œufs' },
  soy: { en: 'Soy', es: 'Soja', zh: '大豆', fr: 'Soja' },
}
