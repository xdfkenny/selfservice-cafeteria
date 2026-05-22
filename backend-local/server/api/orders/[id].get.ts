import { defineEventHandler, createError } from 'h3'
import { getMockOrders } from '../../../mocks/orders'

export default defineEventHandler(async (event) => {
  const id = event.context.params?.id
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Bad Request' })
  }

  const order = getMockOrders().find(o => o.id === id)
  if (!order) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' })
  }

  return order
})
