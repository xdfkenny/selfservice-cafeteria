import type { Cart, Order } from 'shared/types'
import { isValidCart, normalizeCart } from '../../../utils/cartNormalization'
import {
  assertNoSensitiveCardData,
  buildTerminalTicket,
  getCardTerminalGuestUserId,
  refundPaymentReference,
  runPaymentTerminalSale,
} from '../../../utils/paymentTerminal'
import { createStoredOrder } from '../../../utils/orderData'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ userId?: string; cart?: Cart }>(event)
  assertNoSensitiveCardData(body)

  if (!isValidCart(body.cart)) {
    throw createError({ statusCode: 400, statusMessage: 'A valid cart is required' })
  }

  const normalizedCart = await normalizeCart(event, body.cart)
  const ticket = buildTerminalTicket()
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
      body.userId?.trim() || getCardTerminalGuestUserId(),
      normalizedCart,
      {
        paymentMethod: 'card',
        paymentReference,
      },
    )
    return order satisfies Order
  } catch (error) {
    const refunded = await refundPaymentReference(event, paymentReference)
    console.error('Failed to store card order after terminal approval', {
      ticket: paymentReference.ticket,
      operationNumber: paymentReference.operationNumber,
      refunded,
    })
    throw error
  }
})
