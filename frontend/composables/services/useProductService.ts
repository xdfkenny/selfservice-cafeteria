import { readonly, ref } from 'vue'
import type { Product, Category } from 'shared/types'

export interface ProductFilters {
  category?: string
  dietary?: string[]
  inStockOnly?: boolean
}

export type ProductCatalogSource =
  | 'api'
  | 'api-cache'
  | 'local-cache'
  | 'peer-cache'
  | 'p2p-cache'
  | 'stale-cache'
  | 'local'
  | 'local-fallback'

export interface ProductCatalogStatus {
  source: ProductCatalogSource
  isFallback: boolean
  isOffline: boolean
  updatedAt: string | null
  productCount: number
  errorMessage: string
  versionHash: string
}

const MOCK_PRODUCT_IMAGE = '/images/placeholder-product.svg'

export const mockProducts: Product[] = [
  {
    id: 'prod-1',
    name: { en: 'Grilled Chicken', zh: '烤鸡' },
    description: { en: 'Herb-marinated grilled chicken breast', zh: '香草腌制烤鸡胸肉' },
    price: 5.50,
    category: 'hot-meals',
    image: MOCK_PRODUCT_IMAGE,
    stock: 20,
    portionSizes: [
      { key: 'regular', label: { en: 'Regular', zh: '标准' }, priceModifier: 0 },
      { key: 'large', label: { en: 'Large', zh: '大份' }, priceModifier: 2.00 },
    ],
    allergens: [],
    dietary: ['gluten-free', 'low-sodium'],
    nutrition: { calories: 350, protein: 42, carbs: 10, fat: 16, sodium: 480, sugar: 1 },
    isMealOfTheDay: true,
    isCombo: false,
    preparationTimeMinutes: 10,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-04-01T00:00:00Z',
  },
  {
    id: 'prod-2',
    name: { en: 'Caesar Salad', zh: '凯撒沙拉' },
    description: { en: 'Fresh romaine lettuce with parmesan', zh: '新鲜罗马生菜配帕玛森芝士' },
    price: 4.50,
    category: 'cold-meals',
    image: MOCK_PRODUCT_IMAGE,
    stock: 15,
    portionSizes: [
      { key: 'regular', label: { en: 'Regular', zh: '标准' }, priceModifier: 0 },
    ],
    allergens: ['dairy', 'gluten'],
    dietary: ['vegetarian'],
    nutrition: { calories: 280, protein: 12, carbs: 18, fat: 20, sodium: 520, sugar: 4 },
    isMealOfTheDay: false,
    isCombo: false,
    preparationTimeMinutes: 5,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-04-01T00:00:00Z',
  },
  {
    id: 'prod-3',
    name: { en: 'Chocolate Chip Cookie', zh: '巧克力曲奇' },
    description: { en: 'Soft-baked cookie with dark chocolate chips', zh: '软烤黑巧克力曲奇' },
    price: 1.50,
    category: 'snacks',
    image: MOCK_PRODUCT_IMAGE,
    stock: 50,
    portionSizes: [
      { key: 'small', label: { en: '1 pc', zh: '1块' }, priceModifier: 0 },
      { key: 'regular', label: { en: '3 pcs', zh: '3块' }, priceModifier: 2.50 },
    ],
    allergens: ['gluten', 'dairy', 'eggs'],
    dietary: ['vegetarian'],
    nutrition: { calories: 180, protein: 3, carbs: 26, fat: 8, sodium: 120, sugar: 14 },
    isMealOfTheDay: false,
    isCombo: false,
    preparationTimeMinutes: 1,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-04-01T00:00:00Z',
  },
  {
    id: 'prod-4',
    name: { en: 'Orange Juice', zh: '橙汁' },
    description: { en: 'Freshly squeezed orange juice', zh: '鲜榨橙汁' },
    price: 2.00,
    category: 'beverages',
    image: MOCK_PRODUCT_IMAGE,
    stock: 30,
    portionSizes: [
      { key: 'small', label: { en: 'Small', zh: '小杯' }, priceModifier: 0 },
      { key: 'regular', label: { en: 'Regular', zh: '中杯' }, priceModifier: 0.50 },
      { key: 'large', label: { en: 'Large', zh: '大杯' }, priceModifier: 1.00 },
    ],
    allergens: [],
    dietary: ['vegan', 'gluten-free', 'low-sodium', 'low-sugar'],
    nutrition: { calories: 120, protein: 2, carbs: 28, fat: 0, sodium: 5, sugar: 22 },
    isMealOfTheDay: false,
    isCombo: false,
    preparationTimeMinutes: 2,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-04-01T00:00:00Z',
  },
  {
    id: 'prod-5',
    name: { en: 'Chocolate Brownie', zh: '巧克力布朗尼' },
    description: { en: 'Rich fudge brownie with walnuts', zh: '浓郁核桃巧克力布朗尼' },
    price: 2.50,
    category: 'desserts',
    image: MOCK_PRODUCT_IMAGE,
    stock: 10,
    portionSizes: [
      { key: 'regular', label: { en: 'Regular', zh: '标准' }, priceModifier: 0 },
    ],
    allergens: ['gluten', 'dairy', 'eggs', 'nuts'],
    dietary: ['vegetarian'],
    nutrition: { calories: 320, protein: 4, carbs: 40, fat: 18, sodium: 150, sugar: 28 },
    isMealOfTheDay: false,
    isCombo: false,
    preparationTimeMinutes: 1,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-04-01T00:00:00Z',
  },
  {
    id: 'prod-6',
    name: { en: 'Beef Noodle Soup', zh: '牛肉面' },
    description: { en: 'Hand-pulled noodles in beef broth', zh: '手工拉面牛肉汤' },
    price: 6.00,
    category: 'hot-meals',
    image: MOCK_PRODUCT_IMAGE,
    stock: 0,
    portionSizes: [
      { key: 'regular', label: { en: 'Regular', zh: '标准' }, priceModifier: 0 },
      { key: 'large', label: { en: 'Large', zh: '大份' }, priceModifier: 2.50 },
    ],
    allergens: ['gluten', 'soy'],
    dietary: ['low-sugar'],
    nutrition: { calories: 480, protein: 28, carbs: 62, fat: 14, sodium: 890, sugar: 3 },
    isMealOfTheDay: false,
    isCombo: true,
    comboItems: ['prod-4'],
    preparationTimeMinutes: 12,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-04-01T00:00:00Z',
  },
  {
    id: 'prod-7',
    name: { en: 'Fruit Cup', zh: '水果杯' },
    description: { en: 'Seasonal fresh fruit assortment', zh: '时令鲜果拼盘' },
    price: 3.00,
    category: 'cold-meals',
    image: MOCK_PRODUCT_IMAGE,
    stock: 3,
    portionSizes: [
      { key: 'small', label: { en: 'Small', zh: '小杯' }, priceModifier: 0 },
      { key: 'regular', label: { en: 'Regular', zh: '中杯' }, priceModifier: 1.00 },
    ],
    allergens: [],
    dietary: ['vegan', 'gluten-free', 'low-sodium', 'low-fat', 'low-sugar'],
    nutrition: { calories: 90, protein: 1, carbs: 22, fat: 0, sodium: 3, sugar: 16 },
    isMealOfTheDay: false,
    isCombo: false,
    preparationTimeMinutes: 3,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-04-01T00:00:00Z',
  },
  {
    id: 'prod-8',
    name: { en: 'Milk', zh: '牛奶' },
    description: { en: 'Fresh whole milk', zh: '新鲜全脂牛奶' },
    price: 1.50,
    category: 'beverages',
    image: MOCK_PRODUCT_IMAGE,
    stock: 25,
    portionSizes: [
      { key: 'small', label: { en: 'Small', zh: '小杯' }, priceModifier: 0 },
      { key: 'regular', label: { en: 'Regular', zh: '中杯' }, priceModifier: 0.50 },
    ],
    allergens: ['dairy'],
    dietary: ['gluten-free', 'low-sodium'],
    nutrition: { calories: 150, protein: 8, carbs: 12, fat: 8, sodium: 120, sugar: 12 },
    isMealOfTheDay: false,
    isCombo: false,
    preparationTimeMinutes: 1,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-04-01T00:00:00Z',
  },
  {
    id: 'prod-9',
    name: { en: 'Veggie Wrap', zh: '蔬菜卷' },
    description: { en: 'Whole wheat wrap with mixed vegetables', zh: '全麦蔬菜卷饼' },
    price: 4.00,
    category: 'cold-meals',
    image: MOCK_PRODUCT_IMAGE,
    stock: 8,
    portionSizes: [
      { key: 'regular', label: { en: 'Regular', zh: '标准' }, priceModifier: 0 },
    ],
    allergens: ['gluten'],
    dietary: ['vegan', 'low-fat'],
    nutrition: { calories: 220, protein: 8, carbs: 34, fat: 6, sodium: 340, sugar: 5 },
    isMealOfTheDay: false,
    isCombo: false,
    preparationTimeMinutes: 5,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-04-01T00:00:00Z',
  },
  {
    id: 'prod-10',
    name: { en: 'Special Combo A', zh: '特惠套餐A' },
    description: { en: 'Grilled Chicken + Orange Juice + Cookie', zh: '烤鸡+橙汁+曲奇' },
    price: 7.50,
    category: 'specials',
    image: MOCK_PRODUCT_IMAGE,
    stock: 5,
    portionSizes: [
      { key: 'regular', label: { en: 'Regular', zh: '标准' }, priceModifier: 0 },
    ],
    allergens: ['gluten', 'dairy'],
    dietary: ['gluten-free', 'low-sodium'],
    nutrition: { calories: 650, protein: 47, carbs: 64, fat: 24, sodium: 605, sugar: 37 },
    isMealOfTheDay: false,
    isCombo: true,
    comboItems: ['prod-1', 'prod-4', 'prod-3'],
    customizations: [
      { id: 'no-juice', label: { en: 'No Orange Juice', zh: '不加橙汁' }, priceModifier: -2.00 },
    ],
    preparationTimeMinutes: 10,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-04-01T00:00:00Z',
  },
]

interface ApiProductCache {
  expiresAt: number
  data: Product[]
  versionHash: string
  updatedAt: string | null
}

interface PersistedProductCache {
  savedAt: number
  data: Product[]
  versionHash: string
  updatedAt: string | null
}

const API_CACHE_TTL_MS = 30_000
const PERSISTED_API_CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000
const PERSISTED_API_CACHE_KEY = 'kiosk:product-catalog:last-successful'

export function normalizeProductCatalogSource(source: string | null): ProductCatalogSource {
  if (source === 'origin') return 'api'
  if (source === 'local-cache') return 'local-cache'
  if (source === 'peer-cache') return 'peer-cache'
  if (source === 'local-fallback') return 'local-fallback'
  return 'api'
}

function hasProducts(input: unknown): input is Product[] {
  return Array.isArray(input) && input.length > 0
}

function readPersistedApiCache(): ApiProductCache | null {
  if (!import.meta.client) return null

  try {
    const rawCache = window.localStorage.getItem(PERSISTED_API_CACHE_KEY)
    if (!rawCache) return null

    const parsed = JSON.parse(rawCache) as Partial<PersistedProductCache>
    if (!hasProducts(parsed.data)) return null
    if (typeof parsed.savedAt !== 'number' || Date.now() - parsed.savedAt > PERSISTED_API_CACHE_MAX_AGE_MS) {
      return null
    }

    return {
      data: parsed.data,
      expiresAt: 0,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
      versionHash: typeof parsed.versionHash === 'string' ? parsed.versionHash : '',
    }
  } catch {
    return null
  }
}

function persistApiCache(products: Product[], versionHash: string, updatedAt: string | null) {
  if (!import.meta.client || !products.length) return

  try {
    const cache: PersistedProductCache = {
      data: products,
      savedAt: Date.now(),
      updatedAt,
      versionHash,
    }
    window.localStorage.setItem(PERSISTED_API_CACHE_KEY, JSON.stringify(cache))
  } catch {
    // Storage can be unavailable in locked-down kiosk browsers. In-memory cache still works.
  }
}

export const useProductService = () => {
  const config = useRuntimeConfig() as { public?: { productServiceMode?: string } }
  const MODE = (config.public?.productServiceMode === 'api' ? 'api' : 'local') as 'local' | 'api'
  const catalogStatus = ref<ProductCatalogStatus>({
    source: MODE === 'api' ? 'api' : 'local',
    isFallback: false,
    isOffline: false,
    updatedAt: null,
    productCount: 0,
    errorMessage: '',
    versionHash: '',
  })

  const simulateDelay = (ms = 300) => new Promise(resolve => setTimeout(resolve, ms))
  let apiCache: ApiProductCache | null = null
  let apiInflight: Promise<Product[]> | null = null

  function setCatalogStatus(
    source: ProductCatalogSource,
    products: Product[],
    error?: unknown,
    options: { updatedAt?: string | null, versionHash?: string } = {},
  ) {
    catalogStatus.value = {
      source,
      isFallback: source === 'stale-cache' || source === 'local-fallback',
      isOffline: source === 'stale-cache' || source === 'local-fallback',
      updatedAt: options.updatedAt ?? new Date().toISOString(),
      productCount: products.length,
      errorMessage: error instanceof Error ? error.message : error ? String(error) : '',
      versionHash: options.versionHash ?? '',
    }
  }

  function getHeaderDate(headers: Headers, name: string): string | null {
    const value = Number.parseInt(headers.get(name) || '', 10)
    if (!Number.isFinite(value) || value <= 0) return null
    return new Date(value).toISOString()
  }

  function filterProducts(products: Product[], filters?: ProductFilters): Product[] {
    let result = [...products]

    if (filters?.category) {
      result = result.filter(p => p.category === filters.category)
    }

    if (filters?.dietary && filters.dietary.length > 0) {
      result = result.filter((p: Product) =>
        filters.dietary!.every((d: string) => p.dietary.includes(d as any))
      )
    }

    if (filters?.inStockOnly) {
      result = result.filter((p: Product) => p.stock > 0)
    }

    return result
  }

  const getApiProducts = async (): Promise<Product[]> => {
    const now = Date.now()
    if (apiCache && apiCache.expiresAt > now) {
      setCatalogStatus('api-cache', apiCache.data, undefined, {
        updatedAt: apiCache.updatedAt,
        versionHash: apiCache.versionHash,
      })
      return apiCache.data
    }

    if (!apiInflight) {
      apiInflight = $fetch.raw<Product[]>('/api/products')
        .then((response) => {
          const products = response._data
          if (!Array.isArray(products) || products.length === 0) {
            throw new Error('Product service returned an empty catalog')
          }

          const versionHash = response.headers.get('X-Product-Catalog-Version') || ''
          const updatedAt = getHeaderDate(response.headers, 'X-Product-Catalog-Fetched-At')
          const source = normalizeProductCatalogSource(response.headers.get('X-Product-Catalog-Source'))

          apiCache = {
            data: products,
            expiresAt: Date.now() + API_CACHE_TTL_MS,
            updatedAt,
            versionHash,
          }
          persistApiCache(products, versionHash, updatedAt)
          setCatalogStatus(source, products, undefined, { updatedAt, versionHash })
          return products
        })
        .catch((error) => {
          if (apiCache?.data.length) {
            setCatalogStatus('stale-cache', apiCache.data, error, {
              updatedAt: apiCache.updatedAt,
              versionHash: apiCache.versionHash,
            })
            return apiCache.data
          }

          const persistedCache = readPersistedApiCache()
          if (persistedCache) {
            setCatalogStatus('stale-cache', persistedCache.data, error, {
              updatedAt: persistedCache.updatedAt,
              versionHash: persistedCache.versionHash,
            })
            return persistedCache.data
          }

          setCatalogStatus('local-fallback', mockProducts, error)
          return mockProducts
        })
        .finally(() => {
          apiInflight = null
        })
    }

    return apiInflight
  }

  const getProducts = async (filters?: ProductFilters): Promise<Product[]> => {
    if (MODE === 'api') {
      return filterProducts(await getApiProducts(), filters)
    }

    await simulateDelay()
    setCatalogStatus('local', mockProducts)
    return filterProducts(mockProducts, filters)
  }

  const getCategories = async (): Promise<string[]> => {
    if (MODE === 'api') {
      const products = await getApiProducts()
      const cats = new Set(products.map(p => p.category))
      return Array.from(cats)
    }

    await simulateDelay()

    const cats = new Set(mockProducts.map(p => p.category))
    return Array.from(cats)
  }

  const searchProducts = async (query: string): Promise<Product[]> => {
    if (MODE === 'api') {
      const products = await getApiProducts()
      const q = query.toLowerCase()
      return products.filter(p => {
        const nameMatch = Object.values(p.name).some((v: string) => v.toLowerCase().includes(q))
        const descMatch = Object.values(p.description).some((v: string) => v.toLowerCase().includes(q))
        return nameMatch || descMatch
      })
    }

    await simulateDelay()

    const q = query.toLowerCase()
    return mockProducts.filter(p => {
      const nameMatch = Object.values(p.name).some((v: string) => v.toLowerCase().includes(q))
      const descMatch = Object.values(p.description).some((v: string) => v.toLowerCase().includes(q))
      return nameMatch || descMatch
    })
  }

  const getProduct = async (id: string): Promise<Product | null> => {
    if (MODE === 'api') {
      const products = await getApiProducts()
      const product = products.find(p => p.id === id)
      return product ? { ...product } : null
    }

    await simulateDelay()

    const product = mockProducts.find(p => p.id === id)
    return product ? { ...product } : null
  }

  const getMealOfTheDay = async (): Promise<Product | null> => {
    if (MODE === 'api') {
      const products = await getApiProducts()
      const featured = products.find(p => p.stock > 0 && p.category === 'hot-meals')
        ?? products.find(p => p.stock > 0)
        ?? products[0]
      return featured ? { ...featured, isMealOfTheDay: true } : null
    }

    await simulateDelay()

    const motd = mockProducts.find(p => p.isMealOfTheDay)
    return motd ? { ...motd } : null
  }

  const getLowStockProducts = async (): Promise<Product[]> => {
    if (MODE === 'api') {
      const products = await getApiProducts()
      return products
        .filter((p: Product) => p.stock > 0 && p.stock <= 5)
        .map((p: Product) => ({ ...p }))
    }

    await simulateDelay()

    return mockProducts
      .filter((p: Product) => p.stock > 0 && p.stock <= 5)
      .map((p: Product) => ({ ...p }))
  }

  return {
    catalogStatus: readonly(catalogStatus),
    getProducts,
    getCategories,
    searchProducts,
    getProduct,
    getMealOfTheDay,
    getLowStockProducts,
  }
}
