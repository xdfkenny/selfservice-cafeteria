import type { OrderStatus } from 'shared/types'
import { updateStoredOrderStatus } from '../../../utils/orderData'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Order ID is required' })
  }

  const body = await readBody<{ status?: OrderStatus }>(event)
  if (!body.status) {
    throw createError({ statusCode: 400, statusMessage: 'Order status is required' })
  }

  return { order: await updateStoredOrderStatus(id, body.status) }
})
