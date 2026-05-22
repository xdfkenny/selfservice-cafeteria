import { defineEventHandler, createError } from 'h3'
import { getMockUsers } from '../../../mocks/users'
import { getMockOrders } from '../../../mocks/orders'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  if (!body?.userId || !body?.items) {
    throw createError({ statusCode: 400, statusMessage: 'Bad Request' })
  }

  const { userId, items } = body as {
    userId: string
    items: { productId: string; unitPrice: number; quantity: number }[]
  }

  const user = getMockUsers().find(u => u.id === userId)
  if (!user) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' })
  }

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  const tax = Math.round(subtotal * 0.08)
  const total = subtotal + tax

  if (user.balance < total) {
    throw createError({ statusCode: 400, statusMessage: 'Insufficient balance' })
  }

  const existingOrders = getMockOrders()
  const orderNumber = String(existingOrders.length + 1).padStart(4, '0')
  const orderId = `ord-${String(existingOrders.length + 1).padStart(3, '0')}`

  user.balance -= total

  const order = {
    id: orderId,
    userId,
    items,
    subtotal,
    discounts: [],
    tax,
    total,
    paymentMethod: 'balance' as const,
    status: 'pending' as const,
    orderNumber,
    createdAt: new Date().toISOString(),
  }

  return { order, remainingBalance: user.balance }
})
