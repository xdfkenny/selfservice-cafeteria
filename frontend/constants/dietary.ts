import { DIETARY_PRESENTATION } from './kioskPresentation'

export interface DietaryLabel {
  labelKey: string
  color: 'success' | 'warning' | 'primary' | 'info' | 'danger'
  icon: string
  tone?: string
}

export const DIETARY_LABELS: Record<string, DietaryLabel> = {
  vegetarian: {
    labelKey: 'menu.filters.vegetarian',
    color: 'success',
    icon: DIETARY_PRESENTATION.vegetarian.icon,
    tone: DIETARY_PRESENTATION.vegetarian.tone,
  },
  vegan: {
    labelKey: 'menu.filters.vegan',
    color: 'success',
    icon: DIETARY_PRESENTATION.vegan.icon,
    tone: DIETARY_PRESENTATION.vegan.tone,
  },
  glutenFree: {
    labelKey: 'menu.filters.glutenFree',
    color: 'warning',
    icon: DIETARY_PRESENTATION.glutenFree.icon,
    tone: DIETARY_PRESENTATION.glutenFree.tone,
  },
  halal: {
    labelKey: 'menu.filters.halal',
    color: 'primary',
    icon: DIETARY_PRESENTATION.halal.icon,
    tone: DIETARY_PRESENTATION.halal.tone,
  },
  lowSodium: {
    labelKey: 'menu.filters.lowSodium',
    color: 'info',
    icon: DIETARY_PRESENTATION.lowSodium.icon,
    tone: DIETARY_PRESENTATION.lowSodium.tone,
  },
  lowSugar: {
    labelKey: 'menu.filters.lowSugar',
    color: 'info',
    icon: DIETARY_PRESENTATION.lowSugar.icon,
    tone: DIETARY_PRESENTATION.lowSugar.tone,
  },
  lactoseFree: {
    labelKey: 'menu.filters.glutenFree',
    color: 'warning',
    icon: DIETARY_PRESENTATION.lactoseFree.icon,
    tone: DIETARY_PRESENTATION.lactoseFree.tone,
  },
  nutFree: {
    labelKey: 'product.allergens.title',
    color: 'danger',
    icon: DIETARY_PRESENTATION.nutFree.icon,
    tone: DIETARY_PRESENTATION.nutFree.tone,
  },
}
