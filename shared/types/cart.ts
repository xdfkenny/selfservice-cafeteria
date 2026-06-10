import type { Allergen, NutritionInfo } from './product'

export interface CartItem {
  lineId?: string
  productId: string
  name: Record<string, string>
  image: string
  portion: 'small' | 'regular' | 'large'
  quantity: number
  unitPrice: number
  customizations: string[]
  allergens: Allergen[]
  nutrition: NutritionInfo
}

export interface Cart {
  items: CartItem[]
  subtotal: number
  discounts: Discount[]
  tax: number
  total: number
  totalCalories: number
  totalProtein: number
  totalCarbs: number
  totalFat: number
}

export interface Discount {
  type: 'combo' | 'subsidized' | 'promo' | 'birthday'
  label: string
  amount: number
  code?: string
}
