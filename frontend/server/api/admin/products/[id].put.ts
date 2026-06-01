import type { AdminProduct } from '../../../utils/mockAdminData'
import { updateAdminProduct } from '../../../utils/adminData'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Product ID is required' })
  }

  const body = await readBody<Partial<AdminProduct>>(event)
  const product = await updateAdminProduct(id, body)

  return { product }
})
