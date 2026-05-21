export interface User {
  id: string
  name: string
  email: string
  grade: string
  photo: string
  balance: number
  pinHash: string
  faceDescriptor: number[]
  dietaryPreferences: string[]
  allergies: string[]
  language: 'en' | 'es' | 'zh' | 'fr'
  isScholarship: boolean
  isStaff?: boolean
  createdAt: Date
}

export interface ComboItem {
  productId: string
  quantity: number
}

export interface Product {
  id: string
  name: string
  nameTranslations: Record<string, string>
  description: string
  descriptionTranslations: Record<string, string>
  price: number
  originalPrice?: number
  category: 'hot-meals' | 'cold-meals' | 'snacks' | 'beverages' | 'desserts' | 'specials'
  image: string
  allergens: string[]
  dietaryTags: string[]
  nutrition: NutritionInfo
  portionSizes?: PortionSize[]
  customizations?: CustomizationOption[]
  stock: number
  isAvailable: boolean
  isDailySpecial: boolean
  discountPercent?: number
  isCombo?: boolean
  comboItems?: ComboItem[]
}

export type PreOrderPeriod = 'morning' | 'midday' | 'afternoon'
export type PreOrderStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed'

export interface PreOrder {
  id: string
  date: string
  period: PreOrderPeriod
  items: CartItem[]
  status: PreOrderStatus
  createdAt: Date
}

export interface NutritionInfo {
  calories: number
  protein: number
  carbs: number
  fat: number
  sodium: number
  sugar: number
}

export interface PortionSize {
  name: string
  priceModifier: number
}

export interface CustomizationOption {
  name: string
  priceModifier: number
  type: 'add' | 'remove'
}

export interface CartItem {
  product: Product
  quantity: number
  portionSize?: string
  customizations: string[]
}

export interface Order {
  id: string
  userId: string
  items: CartItem[]
  total: number
  status: 'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled' | 'partial_payment'
  orderNumber: string
  createdAt: Date
  completedAt?: Date
  rating?: number
  feedback?: string
  receiptUrl?: string
}

export interface Transaction {
  id: string
  userId: string
  orderId?: string
  type: 'purchase' | 'recharge' | 'refund'
  amount: number
  balanceAfter: number
  description: string
  createdAt: Date
}

export interface AuthSession {
  token: string
  userId: string
  expiresAt: Date
  lastActivity: Date
}

export interface KioskSettings {
  idleTimeoutSeconds: number
  sessionTimeoutSeconds: number
  maxPinAttempts: number
  lowBalanceThreshold: number
  currency: string
  currencySymbol: string
}
