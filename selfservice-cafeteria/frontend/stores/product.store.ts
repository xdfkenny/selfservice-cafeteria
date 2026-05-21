import { defineStore } from 'pinia'
import type { Product } from '../../shared/types'

export const useProductStore = defineStore('product', () => {
  const products = ref<Product[]>([])
  const categories = ref<string[]>([
    'hot-meals', 'cold-meals', 'snacks', 'beverages', 'desserts', 'specials'
  ])
  const selectedCategory = ref('all')
  const searchQuery = ref('')
  const isLoading = ref(false)
  const dietaryFilters = ref<string[]>([])

  const filteredProducts = computed(() => {
    let result = products.value

    if (selectedCategory.value !== 'all') {
      result = result.filter(p => p.category === selectedCategory.value)
    }

    if (searchQuery.value) {
      const query = searchQuery.value.toLowerCase()
      result = result.filter(p =>
        p.name.toLowerCase().includes(query) ||
        Object.values(p.nameTranslations).some(n => n.toLowerCase().includes(query))
      )
    }

    if (dietaryFilters.value.length > 0) {
      result = result.filter(p =>
        dietaryFilters.value.every(filter => p.dietaryTags.includes(filter))
      )
    }

    return result.filter(p => p.isAvailable)
  })

  const dailySpecials = computed(() =>
    products.value.filter(p => p.isDailySpecial && p.isAvailable)
  )

  async function loadProducts() {
    isLoading.value = true
    const { MOCK_PRODUCTS } = await import('../../backend-local/mocks/data')
    products.value = MOCK_PRODUCTS
    isLoading.value = false
  }

  function setCategory(category: string) {
    selectedCategory.value = category
  }

  function setSearchQuery(query: string) {
    searchQuery.value = query
  }

  function toggleDietaryFilter(filter: string) {
    const index = dietaryFilters.value.indexOf(filter)
    if (index > -1) {
      dietaryFilters.value.splice(index, 1)
    } else {
      dietaryFilters.value.push(filter)
    }
  }

  return {
    products,
    categories,
    selectedCategory,
    searchQuery,
    isLoading,
    dietaryFilters,
    filteredProducts,
    dailySpecials,
    loadProducts,
    setCategory,
    setSearchQuery,
    toggleDietaryFilter
  }
})
