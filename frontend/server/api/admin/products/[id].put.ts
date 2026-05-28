import { mockProducts } from '../../../utils/mockAdminData'
import type { AdminProduct } from '../../../utils/mockAdminData'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Product ID is required' })
  }

  const body = await readBody<Partial<AdminProduct>>(event)
  const index = mockProducts.findIndex(p => p.id === id)

  if (index === -1) {
    throw createError({ statusCode: 404, statusMessage: 'Product not found' })
  }

  const now = new Date().toISOString()
  mockProducts[index] = {
    ...mockProducts[index],
    ...body,
    id,
    updatedAt: now,
  }

  return { product: mockProducts[index] }
})
