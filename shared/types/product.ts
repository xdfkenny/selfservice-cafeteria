export interface Product {
  id: string
  name: Record<string, string>
  description: Record<string, string>
  price: number
  category: Category
  sourceCategoryName?: string
  image: string
  stock: number
  portionSizes: PortionSize[]
  allergens: Allergen[]
  dietary: DietaryRestriction[]
  nutrition: NutritionInfo
  isMealOfTheDay: boolean
  isCombo: boolean
  comboItems?: string[]
  customizations?: CustomizationOption[]
  preparationTimeMinutes: number
  createdAt: string
  updatedAt: string
}

export type Category = 'hot-meals' | 'cold-meals' | 'snacks' | 'beverages' | 'desserts' | 'specials'

export interface PortionSize {
  key: 'small' | 'regular' | 'large'
  label: Record<string, string>
  priceModifier: number
}

export interface CustomizationOption {
  id: string
  label: Record<string, string>
  priceModifier: number
}

export interface NutritionInfo {
  calories: number
  protein: number
  carbs: number
  fat: number
  sodium: number
  sugar: number
}

export type Allergen = 'nuts' | 'dairy' | 'gluten' | 'seafood' | 'eggs' | 'soy'
export type DietaryRestriction = 'vegetarian' | 'vegan' | 'gluten-free' | 'halal' | 'kosher' | 'low-sodium' | 'low-sugar' | 'low-fat'
