import { faker } from '@faker-js/faker'
import type { Transaction } from '../../shared/types'
import { mockOrders } from './orders'

const userIds = Array.from({ length: 22 }, (_, i) => `user-${String(i + 1).padStart(3, '0')}`)

const orderIds = mockOrders.map(o => o.id)
const ordersByDate = [...mockOrders].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

const userBalances = new Map<string, number>()
for (const uid of userIds) {
  userBalances.set(uid, faker.number.int({ min: 3000, max: 6000 }))
}

const transactions: Transaction[] = []

function addTxn(
  userId: string,
  orderId: string,
  type: Transaction['type'],
  amount: number,
  createdAt: string
) {
  const current = userBalances.get(userId) ?? 0
  let balanceAfter: number

  if (type === 'purchase' || type === 'refund') {
    balanceAfter = current - amount
  } else if (type === 'recharge') {
    balanceAfter = current + Math.abs(amount)
  } else {
    balanceAfter = current + amount
  }

  userBalances.set(userId, balanceAfter)

  transactions.push({
    id: `txn-${String(transactions.length + 1).padStart(3, '0')}`,
    userId,
    orderId,
    type,
    amount,
    balanceBefore: current,
    balanceAfter,
    createdAt,
  })
}

// 1. Purchase transactions for each order
for (const order of ordersByDate) {
  addTxn(order.userId, order.id, 'purchase', order.total, order.createdAt)
}

// 2. Recharge transactions (distributed across users and dates)
for (let i = 0; i < 55; i++) {
  const userId = faker.helpers.arrayElement(userIds)
  const daysAgo = faker.number.int({ min: 1, max: 28 })
  const amount = -faker.number.int({ min: 500, max: 3000 })
  const createdAt = new Date(Date.now() - daysAgo * 86400000 - faker.number.int({ min: 0, max: 86399999 })).toISOString()
  addTxn(userId, `ord-${String(faker.number.int({ min: 1, max: 50 })).padStart(3, '0')}`, 'recharge', amount, createdAt)
}

// 3. Refund transactions (a few)
for (let i = 0; i < 8; i++) {
  const orderId = faker.helpers.arrayElement(orderIds)
  const order = mockOrders.find(o => o.id === orderId)
  if (!order) continue
  const amount = Math.round(order.total * 0.5)
  const createdAt = new Date(new Date(order.createdAt).getTime() + 3600000 * faker.number.int({ min: 1, max: 48 })).toISOString()
  addTxn(order.userId, orderId, 'refund', -amount, createdAt)
}

// Sort all transactions by date
transactions.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

// Re-assign sequential IDs after sorting
export const mockTransactions: Transaction[] = transactions.map((txn, i) => ({
  ...txn,
  id: `txn-${String(i + 1).padStart(3, '0')}`,
}))

export function getMockTransactions(): Transaction[] {
  return mockTransactions
}
