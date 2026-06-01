import { getStoredOrdersByUser } from '../../../utils/orderData'

export default defineEventHandler(async (event) => {
  const userId = getRouterParam(event, 'userId')
  if (!userId) {
    throw createError({ statusCode: 400, statusMessage: 'User ID is required' })
  }

  return getStoredOrdersByUser(userId)
})
