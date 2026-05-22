import { defineEventHandler, createError } from 'h3'
import { getMockOrders } from '../../../../mocks/orders'

export default defineEventHandler(async (event) => {
  const userId = event.context.params?.userId
  if (!userId) {
    throw createError({ statusCode: 400, statusMessage: 'Bad Request' })
  }

  return getMockOrders().filter(o => o.userId === userId)
})
