export interface DietaryLabel {
  labelKey: string
  color: 'success' | 'warning' | 'primary' | 'info' | 'danger'
  icon: string
}

export const DIETARY_LABELS: Record<string, DietaryLabel> = {
  vegetarian: { labelKey: 'menu.filters.vegetarian', color: 'success', icon: 'Sprout' },
  vegan: { labelKey: 'menu.filters.vegan', color: 'success', icon: 'Leaf' },
  glutenFree: { labelKey: 'menu.filters.glutenFree', color: 'warning', icon: 'Grape' },
  halal: { labelKey: 'menu.filters.halal', color: 'primary', icon: 'Moon' },
  lowSodium: { labelKey: 'menu.filters.lowSodium', color: 'info', icon: 'ColdDrink' },
  lowSugar: { labelKey: 'menu.filters.lowSugar', color: 'info', icon: 'Sugar' },
  lactoseFree: { labelKey: 'menu.filters.lactoseFree', color: 'warning', icon: 'MilkTea' },
  nutFree: { labelKey: 'menu.filters.nutFree', color: 'danger', icon: 'Peanut' },
}
