import { readAdminProducts } from '../../../utils/adminData'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const search = String(query.search || '').toLowerCase().trim()

  let result = await readAdminProducts()
  if (search) {
    result = result.filter(p =>
      p.name.toLowerCase().includes(search) ||
      p.category.toLowerCase().includes(search)
    )
  }

  return { products: result }
})
