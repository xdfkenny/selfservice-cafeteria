import { rateStoredOrder } from '../../../utils/orderData'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  const body = await readBody<{ rating?: number }>(event)

  if (!id || typeof body.rating !== 'number') {
    throw createError({ statusCode: 400, statusMessage: 'Order ID and rating are required' })
  }

  if (body.rating < 1 || body.rating > 5) {
    throw createError({ statusCode: 400, statusMessage: 'Rating must be between 1 and 5' })
  }

  await rateStoredOrder(id, body.rating)
  return { ok: true }
})
