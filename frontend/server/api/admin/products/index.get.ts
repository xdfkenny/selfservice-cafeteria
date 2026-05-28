import { mockProducts } from '../../../utils/mockAdminData'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const search = String(query.search || '').toLowerCase().trim()

  let result = [...mockProducts]
  if (search) {
    result = result.filter(p =>
      p.name.toLowerCase().includes(search) ||
      p.category.toLowerCase().includes(search)
    )
  }

  return { products: result }
})
