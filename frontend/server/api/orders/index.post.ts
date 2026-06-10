import type { Cart, Order } from 'shared/types'
import { getAndinoPrototypeUser, isAndinoPrototypeUser } from '../../utils/andino'
import { isValidCart, normalizeCart } from '../../utils/cartNormalization'
import { applyFaceRecordBalanceDelta } from '../../utils/faceDb'
import { createStoredOrder, getStoredOrderByIdempotencyKey } from '../../utils/orderData'
import { getRequestIdempotencyKey } from '../../utils/idempotency'
import { getLogger, serializeError } from '../../utils/logger'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ userId?: string; cart?: Cart }>(event)
  const userId = String(body.userId ?? '').trim()

  if (!userId) {
    throw createError({ statusCode: 400, statusMessage: 'userId is required' })
  }

  if (!body.cart || !isValidCart(body.cart)) {
    throw createError({ statusCode: 400, statusMessage: 'A valid cart with items is required' })
  }

  if (body.cart.items.length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'Cart must contain at least one item' })
  }

  const normalizedCart = await normalizeCart(event, body.cart)
  const idempotencyKey = getRequestIdempotencyKey(event, userId, normalizedCart.total, 'balance-checkout')
  const replayedOrder = await getStoredOrderByIdempotencyKey(idempotencyKey)
  if (replayedOrder) {
    return replayedOrder satisfies Order
  }

  if (isAndinoPrototypeUser(event, userId)) {
    const user = await getAndinoPrototypeUser(event)
    if (user.balance < normalizedCart.total) {
      throw createError({ statusCode: 409, statusMessage: 'Insufficient balance', data: { code: 'INSUFFICIENT_BALANCE' } })
    }

    const order = await createStoredOrder(userId, normalizedCart, { idempotencyKey })
    return order satisfies Order
  }

  // Debit balance first, then create order so we can roll back cleanly.
  // If balance debit fails the order is never created.
  await applyFaceRecordBalanceDelta(userId, -normalizedCart.total, idempotencyKey)

  try {
    const order = await createStoredOrder(userId, normalizedCart, { idempotencyKey })
    return order satisfies Order
  } catch (error) {
    // Rollback: restore the balance since the order failed to persist
    const rollbackIdempotencyKey = `${idempotencyKey}_rollback`
    await applyFaceRecordBalanceDelta(userId, normalizedCart.total, rollbackIdempotencyKey).catch((rollbackError) => {
      getLogger().error({
        component: 'checkout',
        err: serializeError(rollbackError),
        orderErr: serializeError(error),
        userId,
        idempotencyKey,
        rollbackIdempotencyKey,
        amount: normalizedCart.total,
      }, 'failed to rollback balance debit after order creation failure')
    })
    throw error
  }
})
