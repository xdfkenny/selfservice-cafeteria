export const DIETARY_RESTRICTIONS = [
  'vegetarian',
  'vegan',
  'gluten-free',
  'halal',
  'kosher',
  'low-sodium',
  'low-sugar',
] as const

export type DietaryCode = (typeof DIETARY_RESTRICTIONS)[number]

export const DIETARY_LABELS: Record<string, Record<string, string>> = {
  vegetarian: { en: 'Vegetarian', es: 'Vegetariano', zh: '素食', fr: 'Végétarien' },
  vegan: { en: 'Vegan', es: 'Vegano', zh: '纯素', fr: 'Végan' },
  'gluten-free': { en: 'Gluten-Free', es: 'Sin Gluten', zh: '无麸质', fr: 'Sans Gluten' },
  halal: { en: 'Halal', es: 'Halal', zh: '清真', fr: 'Halal' },
  kosher: { en: 'Kosher', es: 'Kosher', zh: '洁食', fr: 'Casher' },
  'low-sodium': { en: 'Low Sodium', es: 'Bajo en Sodio', zh: '低钠', fr: 'Faible en Sodium' },
  'low-sugar': { en: 'Low Sugar', es: 'Bajo en Azúcar', zh: '低糖', fr: 'Faible en Sucre' },
}
