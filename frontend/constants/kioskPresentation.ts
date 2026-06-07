export type KioskTone =
  | 'default'
  | 'muted'
  | 'primary'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'lime'
  | 'steel'

export interface IconPresentation {
  icon: string
  tone: KioskTone
  filled?: boolean
}

export interface CategoryPresentation extends IconPresentation {
  accent: string
  panel: string
}

export interface StatusPresentation extends IconPresentation {
  accent?: string
  surface?: string
  labelKey?: string
}

export const CATEGORY_TRANSLATION_KEYS: Record<string, string> = {
  all: 'menu.categories.all',
  breakfast: 'menu.categories.breakfast',
  lunch: 'menu.categories.lunch',
  'hot-meals': 'menu.categories.hotMeals',
  'cold-meals': 'menu.categories.coldMeals',
  snacks: 'menu.categories.snacks',
  beverages: 'menu.categories.beverages',
  desserts: 'menu.categories.desserts',
  specials: 'menu.categories.specials',
}

export const CATEGORY_PRESENTATION: Record<string, CategoryPresentation> = {
  all: {
    icon: 'grid_view',
    tone: 'default',
    accent: 'var(--kiosk-text)',
    panel: 'var(--kiosk-surface-strong)',
  },
  breakfast: {
    icon: 'breakfast_dining',
    tone: 'warning',
    filled: true,
    accent: 'var(--kiosk-accent)',
    panel: 'color-mix(in srgb, var(--kiosk-accent) 18%, white)',
  },
  lunch: {
    icon: 'restaurant_menu',
    tone: 'primary',
    filled: true,
    accent: 'var(--kiosk-primary)',
    panel: 'color-mix(in srgb, var(--kiosk-primary) 18%, white)',
  },
  'hot-meals': {
    icon: 'local_fire_department',
    tone: 'accent',
    filled: true,
    accent: 'var(--kiosk-category-hot)',
    panel: 'color-mix(in srgb, var(--kiosk-category-hot) 16%, white)',
  },
  'cold-meals': {
    icon: 'ac_unit',
    tone: 'steel',
    accent: 'var(--kiosk-category-cold)',
    panel: 'color-mix(in srgb, var(--kiosk-category-cold) 16%, white)',
  },
  snacks: {
    icon: 'cookie',
    tone: 'warning',
    accent: 'var(--kiosk-category-snack)',
    panel: 'color-mix(in srgb, var(--kiosk-category-snack) 16%, white)',
  },
  beverages: {
    icon: 'local_cafe',
    tone: 'primary',
    accent: 'var(--kiosk-category-drink)',
    panel: 'color-mix(in srgb, var(--kiosk-category-drink) 16%, white)',
  },
  desserts: {
    icon: 'icecream',
    tone: 'danger',
    accent: 'var(--kiosk-category-dessert)',
    panel: 'color-mix(in srgb, var(--kiosk-category-dessert) 16%, white)',
  },
  specials: {
    icon: 'bolt',
    tone: 'lime',
    filled: true,
    accent: 'var(--kiosk-lime)',
    panel: 'color-mix(in srgb, var(--kiosk-lime) 18%, white)',
  },
}

export const DIETARY_PRESENTATION: Record<string, IconPresentation> = {
  vegetarian: { icon: 'eco', tone: 'success', filled: true },
  vegan: { icon: 'spa', tone: 'success', filled: true },
  'gluten-free': { icon: 'grain_off', tone: 'warning' },
  halal: { icon: 'verified_user', tone: 'primary', filled: true },
  kosher: { icon: 'star', tone: 'steel', filled: true },
  'low-sodium': { icon: 'water_drop', tone: 'steel', filled: true },
  'low-sugar': { icon: 'nutrition', tone: 'accent', filled: true },
  'low-fat': { icon: 'monitor_weight', tone: 'primary' },
  lactoseFree: { icon: 'local_drink', tone: 'warning' },
  nutFree: { icon: 'forest', tone: 'success' },
  glutenFree: { icon: 'grain_off', tone: 'warning' },
  lowSodium: { icon: 'water_drop', tone: 'steel', filled: true },
  lowSugar: { icon: 'nutrition', tone: 'accent', filled: true },
}

export const ALLERGEN_PRESENTATION: Record<string, IconPresentation> = {
  nuts: { icon: 'forest', tone: 'danger' },
  dairy: { icon: 'local_drink', tone: 'warning' },
  gluten: { icon: 'bakery_dining', tone: 'warning' },
  seafood: { icon: 'set_meal', tone: 'primary' },
  eggs: { icon: 'egg', tone: 'accent' },
  soy: { icon: 'scatter_plot', tone: 'steel' },
}

export const TRANSACTION_PRESENTATION: Record<string, IconPresentation> = {
  purchase: { icon: 'shopping_bag', tone: 'danger', filled: true },
  recharge: { icon: 'savings', tone: 'success', filled: true },
  refund: { icon: 'reply', tone: 'steel' },
  adjustment: { icon: 'tune', tone: 'primary' },
}

export const PAYMENT_PRESENTATION: Record<string, StatusPresentation> = {
  balance: {
    icon: 'account_balance_wallet',
    tone: 'primary',
    filled: true,
    accent: 'var(--kiosk-primary)',
    surface: 'rgba(20, 110, 104, 0.1)',
  },
  cash: {
    icon: 'payments',
    tone: 'accent',
    filled: true,
    accent: 'var(--kiosk-accent)',
    surface: 'rgba(229, 157, 79, 0.14)',
  },
  split: {
    icon: 'pie_chart',
    tone: 'steel',
    accent: 'var(--kiosk-steel)',
    surface: 'rgba(96, 115, 124, 0.14)',
  },
  card: {
    icon: 'credit_card',
    tone: 'primary',
    filled: true,
    accent: 'var(--kiosk-primary)',
    surface: 'rgba(20, 110, 104, 0.12)',
  },
}

export const BALANCE_PRESENTATION: Record<string, StatusPresentation> = {
  healthy: {
    icon: 'sentiment_satisfied',
    tone: 'success',
    filled: true,
    accent: 'var(--kiosk-success)',
    surface: 'rgba(45, 159, 99, 0.12)',
  },
  warning: {
    icon: 'schedule',
    tone: 'warning',
    filled: true,
    accent: 'var(--kiosk-warning)',
    surface: 'rgba(211, 138, 27, 0.14)',
  },
  critical: {
    icon: 'warning',
    tone: 'danger',
    filled: true,
    accent: 'var(--kiosk-danger)',
    surface: 'rgba(216, 85, 64, 0.14)',
  },
}

export const CHECKOUT_STAGE_PRESENTATION: Record<string, StatusPresentation> = {
  review: { icon: 'receipt_long', tone: 'steel', filled: true },
  verify: { icon: 'verified_user', tone: 'primary', filled: true },
  processing: { icon: 'autorenew', tone: 'accent', filled: true },
  done: { icon: 'task_alt', tone: 'success', filled: true },
}

export const SUPPORT_PRESENTATION = {
  help: { icon: 'support_agent', tone: 'lime', filled: true },
  camera: { icon: 'photo_camera', tone: 'primary' },
  refresh: { icon: 'refresh', tone: 'steel' },
  id: { icon: 'badge', tone: 'accent' },
  language: { icon: 'language', tone: 'primary' },
  start: { icon: 'touch_app', tone: 'primary', filled: true },
  manual: { icon: 'badge', tone: 'accent', filled: true },
  audioOn: { icon: 'volume_up', tone: 'primary', filled: true },
  audioOff: { icon: 'volume_off', tone: 'muted' },
  cart: { icon: 'shopping_cart', tone: 'default', filled: true },
  back: { icon: 'arrow_back', tone: 'default' },
  lock: { icon: 'lock', tone: 'danger', filled: true },
  check: { icon: 'check_circle', tone: 'success', filled: true },
  warning: { icon: 'warning', tone: 'danger', filled: true },
  close: { icon: 'close', tone: 'default' },
  print: { icon: 'print', tone: 'default' },
  receipt: { icon: 'receipt_long', tone: 'steel', filled: true },
} as const
