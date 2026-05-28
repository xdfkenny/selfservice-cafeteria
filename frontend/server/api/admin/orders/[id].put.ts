import { mockOrders } from '../../../utils/mockAdminData'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Order ID is required' })
  }

  const body = await readBody<{ status?: string }>(event)
  const index = mockOrders.findIndex(o => o.id === id)

  if (index === -1) {
    throw createError({ statusCode: 404, statusMessage: 'Order not found' })
  }

  if (body.status) {
    mockOrders[index] = {
      ...mockOrders[index],
      status: body.status,
    }
  }

  return { order: mockOrders[index] }
})
