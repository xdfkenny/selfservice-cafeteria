import { defineEventHandler } from 'h3'
import { getMockProducts } from '../../../mocks/products'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const { category, dietary, inStockOnly, search } = query as {
    category?: string
    dietary?: string
    inStockOnly?: string
    search?: string
  }

  let products = getMockProducts()

  if (category) {
    products = products.filter(p => p.category === category)
  }

  if (dietary) {
    const dietaryArr = dietary.split(',')
    products = products.filter(p => dietaryArr.some(d => p.dietary.includes(d as any)))
  }

  if (inStockOnly === 'true' || inStockOnly === '1') {
    products = products.filter(p => p.stock > 0)
  }

  if (search) {
    const q = search.toLowerCase()
    products = products.filter(p =>
      Object.values(p.name).some(v => v.toLowerCase().includes(q)) ||
      Object.values(p.description).some(v => v.toLowerCase().includes(q))
    )
  }

  return products
})
