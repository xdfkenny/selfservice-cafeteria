import { getStoredOrderStatus } from '../../../utils/orderData'

export default defineEventHandler(async (event) => {
  const orderNumber = getRouterParam(event, 'orderNumber')
  if (!orderNumber) {
    throw createError({ statusCode: 400, statusMessage: 'Order number is required' })
  }

  return {
    status: await getStoredOrderStatus(orderNumber),
  }
})
