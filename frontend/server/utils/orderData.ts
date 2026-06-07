// AGENT 4 — orderData.ts
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { Cart, Order, OrderStatus, PaymentMethod, PaymentReference } from 'shared/types'
import type { AdminOrder } from './mockAdminData'
import { resolveKioskPath } from './runtimePaths'
import { readAdminUsers } from './adminData'

const ordersPath = resolveKioskPath('data', 'orders.json')

let writeLock: Promise<void> = Promise.resolve()

function withWriteLock<T>(fn: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    writeLock = writeLock.then(() => fn().then(resolve, reject), () => fn().then(resolve, reject))
  })
}

async function ensureOrdersFile(): Promise<void> {
  await mkdir(dirname(ordersPath), { recursive: true })

  try {
    await readFile(ordersPath, 'utf8')
  } catch {
    await writeFile(ordersPath, '[]\n', 'utf8')
  }
}

async function writeOrders(orders: Order[]): Promise<void> {
  await mkdir(dirname(ordersPath), { recursive: true })
  await writeFile(ordersPath, `${JSON.stringify(orders, null, 2)}\n`, 'utf8')
}

export async function readOrders(): Promise<Order[]> {
  await ensureOrdersFile()
  const raw = await readFile(ordersPath, 'utf8')

  try {
    const orders = JSON.parse(raw) as Order[]
    return Array.isArray(orders) ? orders : []
  } catch {
    await writeOrders([])
    return []
  }
}

function buildOrderNumber(existingOrders: Order[]): string {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const nextSequence = existingOrders.length + 1
  return `ORD-${today}-${String(nextSequence).padStart(4, '0')}`
}

interface CreateStoredOrderOptions {
  paymentMethod?: PaymentMethod
  paymentReference?: PaymentReference
}

export async function createStoredOrder(
  userId: string,
  cart: Cart,
  options: CreateStoredOrderOptions = {},
): Promise<Order> {
  return withWriteLock(async () => {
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
      createdAt: new Date().toISOString(),
    }

    orders.unshift(order)
    await writeOrders(orders)
    return order
  })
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
