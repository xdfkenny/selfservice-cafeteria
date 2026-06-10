import { defineStore, skipHydrate } from 'pinia'
import { ref, computed } from 'vue'
import type { Product, Category } from 'shared/types/index'
import { useProductService } from '~/composables/services/useProductService'

interface ProductFilters {
  dietary?: string[]
  allergen?: string[]
  minPrice?: number
  maxPrice?: number
  category?: Category
}

export const useProductStore = defineStore('product', () => {
  const productService = useProductService()
  const products = ref<Product[]>([])
  const categories = ref<Category[]>([])
  const searchQuery = ref<string>('')
  const activeFilters = ref<ProductFilters>({})
  const mealOfTheDay = ref<Product | null>(null)
  const catalogStatus = skipHydrate(productService.catalogStatus)

  async function fetchProducts() {
    const nextProducts = await productService.getProducts()
    products.value = nextProducts
    categories.value = Array.from(new Set(nextProducts.map(product => product.category))) as Category[]
    mealOfTheDay.value = nextProducts.find(product => product.isMealOfTheDay)
      ?? nextProducts.find(product => product.stock > 0 && product.category === 'hot-meals')
      ?? nextProducts.find(product => product.stock > 0)
      ?? nextProducts[0]
      ?? null
  }

  function search(query: string) {
    searchQuery.value = query
  }

  function setFilter<K extends keyof ProductFilters>(key: K, value: ProductFilters[K]) {
    activeFilters.value[key] = value
  }

  function clearFilters() {
    activeFilters.value = {}
    searchQuery.value = ''
  }

  function setCategory(category: Category) {
    activeFilters.value.category = category
  }

  async function fetchMealOfTheDay() {
    mealOfTheDay.value = products.value.find(product => product.isMealOfTheDay)
      ?? await productService.getMealOfTheDay()
  }

  const filteredProducts = computed(() => {
    let result = products.value

    if (searchQuery.value) {
      const q = searchQuery.value.toLowerCase()
      result = result.filter((p: Product) =>
        Object.values(p.name).some((n: string) => n.toLowerCase().includes(q)) ||
        Object.values(p.description).some((d: string) => d.toLowerCase().includes(q))
      )
    }

    if (activeFilters.value.category) {
      result = result.filter((p: Product) => p.category === activeFilters.value.category)
    }

    if (activeFilters.value.dietary && activeFilters.value.dietary.length > 0) {
      result = result.filter((p: Product) =>
        activeFilters.value.dietary!.some((d: string) => p.dietary.includes(d as any))
      )
    }

    if (activeFilters.value.allergen && activeFilters.value.allergen.length > 0) {
      result = result.filter((p: Product) =>
        !p.allergens.some((a: string) => activeFilters.value.allergen!.includes(a))
      )
    }

    if (activeFilters.value.minPrice !== undefined) {
      result = result.filter((p: Product) => p.price >= activeFilters.value.minPrice!)
    }

    if (activeFilters.value.maxPrice !== undefined) {
      result = result.filter((p: Product) => p.price <= activeFilters.value.maxPrice!)
    }

    return result
  })

  const lowStockProducts = computed(() => {
    return products.value.filter((p: Product) => p.stock < 5 && p.stock > 0)
  })

  const soldOutProducts = computed(() => {
    return products.value.filter((p: Product) => p.stock === 0)
  })

  return {
    products,
    categories,
    searchQuery,
    activeFilters,
    mealOfTheDay,
    catalogStatus,
    fetchProducts,
    search,
    setFilter,
    clearFilters,
    setCategory,
    fetchMealOfTheDay,
    filteredProducts,
    lowStockProducts,
    soldOutProducts,
  }
})
