import { defineEventHandler, createError } from 'h3'
import { getMockOrders } from '../../../../mocks/orders'

export default defineEventHandler(async (event) => {
  const id = event.context.params?.id
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Bad Request' })
  }

  const body = await readBody(event)
  if (body?.rating == null || typeof body.rating !== 'number') {
    throw createError({ statusCode: 400, statusMessage: 'Bad Request' })
  }

  const { rating } = body as { rating: number }
  if (rating < 1 || rating > 5) {
    throw createError({ statusCode: 400, statusMessage: 'Rating must be between 1 and 5' })
  }

  const order = getMockOrders().find(o => o.id === id)
  if (!order) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' })
  }

  order.rated = rating
  return order
})
