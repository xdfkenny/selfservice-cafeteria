import type { Category, Product } from 'shared/types'

export type CustomMenuCategory = 'breakfast' | 'lunch'
export type MenuCategoryKey = 'all' | CustomMenuCategory | Category

const BASE_CATEGORY_ORDER: Category[] = [
  'hot-meals',
  'cold-meals',
  'snacks',
  'beverages',
  'desserts',
  'specials',
]

const CUSTOM_MENU_CATEGORIES: CustomMenuCategory[] = ['breakfast', 'lunch']

const BREAKFAST_KEYWORDS = [
  'desayuno',
  'empanad',
  'cruasan',
  'croissant',
  'omelette',
  'panqueca',
  'pastelito',
  'pastel andino',
  'cachito',
  'arepa',
  'sandwich',
  'croqueta',
  'tequeno',
  'tequeño',
  'fruta',
  'yogurt',
  'granola',
  'perico',
  'tocineta',
  'nescafe',
  'cafe',
  'café',
  'toddy',
  'te ',
  'té',
  'sopa',
  'chicha',
]

const BREAKFAST_RATION_KEYWORDS = [
  'perico',
  'tocineta',
  'rac de pan',
  'racion de pan',
  'ración de pan',
]

const LUNCH_KEYWORDS = [
  'almuerzo',
  'plato',
  'pasticho',
  'nugget',
  'tender',
  'hamburguesa',
  'pizza',
  'shawarma',
  'hot dog',
  'menu jr',
  'menu',
  'bandeja',
  'proteina',
  'proteína',
  'vegetales salteados',
  'ensalda',
  'ensalada',
  'tostones',
  'pasta',
  'carne mechada',
  'pollo desmechado',
  'tajadas',
  'arepitas',
  'pure',
  'puré',
  'comida rapida',
  'comida rápida',
]

const FAST_LUNCH_KEYWORDS = [
  'tender',
  'nugget',
  'hamburguesa',
  'pizza',
  'shawarma',
  'hot dog',
  'sandwich integral',
  'menu jr',
  'bandeja',
  'meriandes clasico',
  'meriandes clásico',
]

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function buildSearchText(product: Product): string {
  return normalizeText([
    product.sourceCategoryName || '',
    ...Object.values(product.name),
    ...Object.values(product.description),
  ].join(' '))
}

function includesAny(text: string, keywords: string[]): boolean {
  return keywords.some((keyword) => text.includes(normalizeText(keyword)))
}

export function isCustomMenuCategory(category: string): category is CustomMenuCategory {
  return CUSTOM_MENU_CATEGORIES.includes(category as CustomMenuCategory)
}

export function matchesMenuCategory(product: Product, category: MenuCategoryKey): boolean {
  if (category === 'all') return true
  if (category === 'breakfast') return matchesBreakfastCategory(product)
  if (category === 'lunch') return matchesLunchCategory(product)
  return product.category === category
}

export function buildMenuCategoryList(availableCategories: string[], products: Product[]): MenuCategoryKey[] {
  const customCategories = CUSTOM_MENU_CATEGORIES.filter((category) =>
    products.some((product) => matchesMenuCategory(product, category)),
  )

  const baseCategories = BASE_CATEGORY_ORDER.filter((category) => availableCategories.includes(category))
  const extraCategories = availableCategories.filter(
    (category) => !BASE_CATEGORY_ORDER.includes(category as Category),
  ) as Category[]

  return ['all', ...customCategories, ...baseCategories, ...extraCategories]
}

function matchesBreakfastCategory(product: Product): boolean {
  const sourceCategory = normalizeText(product.sourceCategoryName || '')
  const searchText = buildSearchText(product)

  if (sourceCategory.includes('desayuno')) return true

  if (sourceCategory.includes('bebidas calientes') && includesAny(searchText, BREAKFAST_KEYWORDS)) {
    return true
  }

  if (sourceCategory.includes('raciones') && includesAny(searchText, BREAKFAST_RATION_KEYWORDS)) {
    return true
  }

  return includesAny(searchText, BREAKFAST_KEYWORDS)
}

function matchesLunchCategory(product: Product): boolean {
  const sourceCategory = normalizeText(product.sourceCategoryName || '')
  const searchText = buildSearchText(product)

  if (sourceCategory.includes('raciones') && includesAny(searchText, BREAKFAST_RATION_KEYWORDS)) {
    return false
  }

  if (sourceCategory.includes('comida rapida') && includesAny(searchText, FAST_LUNCH_KEYWORDS)) {
    return true
  }

  if (sourceCategory.includes('almuerzo') && includesAny(searchText, LUNCH_KEYWORDS)) {
    return true
  }

  if (sourceCategory.includes('raciones') && includesAny(searchText, LUNCH_KEYWORDS)) {
    return true
  }

  if (product.category === 'hot-meals' && includesAny(searchText, LUNCH_KEYWORDS)) {
    return true
  }

  return false
}
