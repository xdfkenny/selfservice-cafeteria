import type { Cart, Order } from 'shared/types'
import { getAndinoPrototypeUser, isAndinoPrototypeUser } from '../../utils/andino'
import { isValidCart, normalizeCart } from '../../utils/cartNormalization'
import { applyFaceRecordBalanceDelta } from '../../utils/faceDb'
import { createStoredOrder } from '../../utils/orderData'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ userId?: string; cart?: Cart }>(event)
  if (!body.userId || !isValidCart(body.cart)) {
    throw createError({ statusCode: 400, statusMessage: 'userId and a valid cart are required' })
  }

  const normalizedCart = await normalizeCart(event, body.cart)

  if (isAndinoPrototypeUser(event, body.userId)) {
    const user = await getAndinoPrototypeUser(event)
    if (user.balance < normalizedCart.total) {
      throw createError({ statusCode: 409, statusMessage: 'Insufficient balance' })
    }

    const order = await createStoredOrder(body.userId, normalizedCart)
    return order satisfies Order
  }

  await applyFaceRecordBalanceDelta(body.userId, -normalizedCart.total)

  try {
    const order = await createStoredOrder(body.userId, normalizedCart)
    return order satisfies Order
  } catch (error) {
    try {
      await applyFaceRecordBalanceDelta(body.userId, normalizedCart.total)
    } catch (rollbackError) {
      console.error('Failed to rollback face balance after order creation error', rollbackError)
    }

    throw error
  }
})
