export const APP_NAME = 'Cafetines Escolares Meriandes'
export const SCHOOL_NAME = 'Colegio Internacional de Caracas'

export const LANGUAGES = [
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'es', name: 'Espanol', flag: '🇻🇪' },
  { code: 'zh', name: '中文', flag: '🇨🇳' },
  { code: 'fr', name: 'Francais', flag: '🇫🇷' }
] as const

export const CATEGORIES = [
  'hot-meals',
  'cold-meals',
  'snacks',
  'beverages',
  'desserts',
  'specials'
] as const

export const DIETARY_TAGS = [
  'vegetarian',
  'vegan',
  'gluten-free',
  'halal',
  'kosher',
  'low-sodium',
  'low-sugar'
] as const

export const ALLERGENS = [
  'nuts',
  'dairy',
  'gluten',
  'seafood',
  'eggs',
  'soy'
] as const

export const ORDER_STATUS = [
  'pending',
  'preparing',
  'ready',
  'completed',
  'cancelled'
] as const

export const TRANSACTION_TYPES = [
  'purchase',
  'recharge',
  'refund'
] as const

export const PORTION_SIZES = [
  { name: 'small', labelKey: 'small', modifier: -0.2 },
  { name: 'regular', labelKey: 'regular', modifier: 0 },
  { name: 'large', labelKey: 'large', modifier: 0.3 }
] as const

export const KIOSK_CONFIG = {
  IDLE_TIMEOUT_MS: 60000,
  SESSION_TIMEOUT_MS: 300000,
  MAX_PIN_ATTEMPTS: 3,
  LOW_BALANCE_THRESHOLD: 500,
  CURRENCY: 'VES',
  CURRENCY_SYMBOL: 'Bs.',
  STAFF_PIN: '9999'
} as const
