const MODE = 'local'

export function useProductService() {
  const productStore = useProductStore()

  async function getProducts() {
    if (MODE === 'local') {
      await productStore.loadProducts()
      return productStore.products
    }
    const { data } = await useFetch('/api/products')
    return data.value
  }

  async function getCategories() {
    if (MODE === 'local') {
      return productStore.categories
    }
    const { data } = await useFetch('/api/categories')
    return data.value
  }

  async function searchProducts(query: string) {
    if (MODE === 'local') {
      productStore.setSearchQuery(query)
      return productStore.filteredProducts
    }
    const { data } = await useFetch(`/api/products/search?q=${query}`)
    return data.value
  }

  return { getProducts, getCategories, searchProducts }
}
