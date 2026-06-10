// AGENT 4 — orderData.ts
import type { Cart, Order, OrderStatus, PaymentMethod, PaymentReference } from 'shared/types'
import type { AdminOrder } from './mockAdminData'
import { resolveKioskPath } from './runtimePaths'
import { readAdminUsers } from './adminData'
import { atomicWriteJson, atomicReadJson } from './atomicWrite'
import { generateIdempotencyKey, isOrderCompleted, markOrderCompleted, setIdempotencyResult, getIdempotencyResult } from './idempotency'

const ordersPath = resolveKioskPath('data', 'orders.json')

let writeLock: Promise<void> = Promise.resolve()

function withWriteLock<T>(fn: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    writeLock = writeLock.then(() => fn().then(resolve, reject), () => fn().then(resolve, reject))
  })
}

async function writeOrders(orders: Order[]): Promise<void> {
  await atomicWriteJson(ordersPath, orders)
}

export async function readOrders(): Promise<Order[]> {
  return atomicReadJson(ordersPath, () => [] as Order[])
}

function buildOrderNumber(existingOrders: Order[]): string {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const nextSequence = existingOrders.length + 1
  return `ORD-${today}-${String(nextSequence).padStart(4, '0')}`
}

interface CreateStoredOrderOptions {
  paymentMethod?: PaymentMethod
  paymentReference?: PaymentReference
  idempotencyKey?: string
}

export async function createStoredOrder(
  userId: string,
  cart: Cart,
  options: CreateStoredOrderOptions = {},
): Promise<Order> {
  const idKey = options.idempotencyKey || generateIdempotencyKey('order', userId, cart.total.toFixed(2))
  const replayed = getIdempotencyResult<Order>(idKey)
  if (replayed) return replayed

  const storedReplay = await getStoredOrderByIdempotencyKey(idKey)
  if (storedReplay) {
    markOrderCompleted(idKey)
    setIdempotencyResult(idKey, storedReplay)
    return storedReplay
  }

  if (isOrderCompleted(idKey)) {
    throw createError({ statusCode: 409, statusMessage: 'Order idempotency result is unavailable', data: { code: 'IDEMPOTENCY_REPLAY' } })
  }

  return withWriteLock(async () => {
    const replayedInsideLock = getIdempotencyResult<Order>(idKey)
    if (replayedInsideLock) return replayedInsideLock

    const storedReplayInsideLock = await getStoredOrderByIdempotencyKey(idKey)
    if (storedReplayInsideLock) {
      markOrderCompleted(idKey)
      setIdempotencyResult(idKey, storedReplayInsideLock)
      return storedReplayInsideLock
    }

    const orders = await readOrders()
    const order: Order = {
      id: `order_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      userId,
      items: cart.items.map((item) => ({ ...item })),
      subtotal: cart.subtotal,
      discounts: cart.discounts.map((discount) => ({ ...discount })),
      tax: cart.tax,
      total: cart.total,
      paymentMethod: options.paymentMethod || 'balance',
      paymentReference: options.paymentReference ? { ...options.paymentReference } : undefined,
      status: 'pending',
      orderNumber: buildOrderNumber(orders),
      idempotencyKey: idKey,
      createdAt: new Date().toISOString(),
    }

    orders.unshift(order)
    await writeOrders(orders)
    markOrderCompleted(idKey)
    setIdempotencyResult(idKey, order)
    return order
  })
}

export async function getStoredOrderByIdempotencyKey(idempotencyKey: string): Promise<Order | null> {
  const orders = await readOrders()
  return orders.find((order) => order.idempotencyKey === idempotencyKey) ?? null
}

export async function getStoredOrder(orderId: string): Promise<Order | null> {
  const orders = await readOrders()
  return orders.find((order) => order.id === orderId) ?? null
}

export async function getStoredOrdersByUser(userId: string): Promise<Order[]> {
  const orders = await readOrders()
  return orders
    .filter((order) => order.userId === userId)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
}

export async function rateStoredOrder(orderId: string, rating: number): Promise<boolean> {
  return withWriteLock(async () => {
    const orders = await readOrders()
    const index = orders.findIndex((order) => order.id === orderId)
    if (index < 0) {
      throw createError({ statusCode: 404, statusMessage: 'Order not found' })
    }

    orders[index] = {
      ...orders[index],
      rated: rating,
    }

    await writeOrders(orders)
    return true
  })
}

export async function getStoredOrderStatus(orderNumber: string): Promise<OrderStatus> {
  const orders = await readOrders()
  const order = orders.find((entry) => entry.orderNumber === orderNumber)
  if (!order) {
    throw createError({ statusCode: 404, statusMessage: 'Order not found' })
  }

  return order.status
}

export async function updateStoredOrderStatus(orderId: string, status: OrderStatus): Promise<Order> {
  return withWriteLock(async () => {
    const orders = await readOrders()
    const index = orders.findIndex((order) => order.id === orderId)
    if (index < 0) {
      throw createError({ statusCode: 404, statusMessage: 'Order not found' })
    }

    orders[index] = {
      ...orders[index],
      status,
    }

    await writeOrders(orders)
    return orders[index]
  })
}

export async function listAdminOrders(status?: string): Promise<AdminOrder[]> {
  const [orders, users] = await Promise.all([
    readOrders(),
    readAdminUsers(),
  ])
  const usersById = new Map(users.map((user) => [user.id, user.name]))

  return orders
    .filter((order) => !status || order.status === status)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      userId: order.userId,
      userName: usersById.get(order.userId) || order.userId,
      items: order.items.reduce((count, item) => count + item.quantity, 0),
      total: order.total,
      status: order.status,
      paymentMethod: order.paymentMethod,
      createdAt: order.createdAt,
    }))
}
