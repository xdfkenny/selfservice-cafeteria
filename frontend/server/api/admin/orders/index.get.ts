import { mockOrders } from '../../../utils/mockAdminData'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const status = String(query.status || '').trim()

  let result = [...mockOrders]
  if (status) {
    result = result.filter(o => o.status === status)
  }

  return { orders: result }
})
