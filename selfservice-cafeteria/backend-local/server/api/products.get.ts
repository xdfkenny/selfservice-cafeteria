import { MOCK_PRODUCTS } from '../../mocks/data'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const category = query.category as string | undefined
  const search = query.search as string | undefined
  
  let products = MOCK_PRODUCTS.filter(p => p.isAvailable)
  
  if (category && category !== 'all') {
    products = products.filter(p => p.category === category)
  }
  
  if (search) {
    const q = search.toLowerCase()
    products = products.filter(p =>
      p.name.toLowerCase().includes(q) ||
      Object.values(p.nameTranslations).some(n => n.toLowerCase().includes(q))
    )
  }
  
  return products
})
