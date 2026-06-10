import type { Cart, Order } from 'shared/types'
import { isValidCart, normalizeCart } from '../../../utils/cartNormalization'
import {
  assertNoSensitiveCardData,
  buildTerminalTicket,
  getCardTerminalGuestUserId,
  refundPaymentReference,
  runPaymentTerminalSale,
} from '../../../utils/paymentTerminal'
import { createStoredOrder, getStoredOrderByIdempotencyKey } from '../../../utils/orderData'
import { getRequestIdempotencyKey } from '../../../utils/idempotency'
import { getLogger, serializeError } from '../../../utils/logger'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ userId?: string; cart?: Cart }>(event)
  assertNoSensitiveCardData(body)

  if (!isValidCart(body.cart)) {
    throw createError({ statusCode: 400, statusMessage: 'A valid cart is required' })
  }

  const normalizedCart = await normalizeCart(event, body.cart)
  const userId = body.userId?.trim() || getCardTerminalGuestUserId()
  const idempotencyKey = getRequestIdempotencyKey(event, userId, normalizedCart.total, 'card-checkout')
  const replayedOrder = await getStoredOrderByIdempotencyKey(idempotencyKey)
  if (replayedOrder) {
    return replayedOrder satisfies Order
  }

  const ticket = buildTerminalTicket(idempotencyKey)
  const paymentReference = await runPaymentTerminalSale(event, {
    total: normalizedCart.total,
    ticket,
  })

  if (paymentReference.status !== 'approved') {
    throw createError({
      statusCode: 402,
      statusMessage: paymentReference.responseMessage || 'Card payment was not approved',
      data: {
        code: 'CARD_PAYMENT_DECLINED',
        responseCode: paymentReference.responseCode,
        responseMessage: paymentReference.responseMessage,
      },
    })
  }

  try {
    const order = await createStoredOrder(
      userId,
      normalizedCart,
      {
        paymentMethod: 'card',
        paymentReference,
        idempotencyKey,
      },
    )
    return order satisfies Order
  } catch (error) {
    const refunded = await refundPaymentReference(event, paymentReference)
    const logger = getLogger()
    logger.error({
      component: 'card-checkout',
      err: serializeError(error),
      ticket: paymentReference.ticket,
      operationNumber: paymentReference.operationNumber,
      refunded,
      idempotencyKey,
    }, 'failed to store card order after terminal approval')
    if (!refunded) {
      logger.fatal({
        component: 'card-checkout',
        err: serializeError(error),
        ticket: paymentReference.ticket,
        operationNumber: paymentReference.operationNumber,
        idempotencyKey,
      }, 'card payment approved but order persistence and refund both failed')
    }
    throw error
  }
})
