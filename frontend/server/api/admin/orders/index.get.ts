import { listAdminOrders } from '../../../utils/orderData'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const status = String(query.status || '').trim()

  return { orders: await listAdminOrders(status) }
})
