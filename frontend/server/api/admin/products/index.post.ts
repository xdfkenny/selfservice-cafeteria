import type { AdminProduct } from '../../../utils/mockAdminData'
import { createAdminProduct } from '../../../utils/adminData'

export default defineEventHandler(async (event) => {
  const body = await readBody<Partial<AdminProduct>>(event)

  if (!body.name || typeof body.price !== 'number' || !body.category || typeof body.stock !== 'number') {
    throw createError({ statusCode: 400, statusMessage: 'name, price, category, and stock are required' })
  }

  const product = await createAdminProduct({
    name: body.name,
    price: body.price,
    category: body.category,
    stock: body.stock,
    active: body.active ?? true,
    image: body.image,
  })

  return { product }
})
