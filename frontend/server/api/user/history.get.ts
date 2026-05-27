import type { Transaction } from 'shared/types'
import { readFaceRecords } from '../../utils/faceDb'
import { seedUsers } from '../../utils/mockUsers'
import { getAndinoPrototypeUser, isAndinoPrototypeUser } from '../../utils/andino'

function buildMockHistory(userId: string, balance: number): Transaction[] {
  return [
    {
      id: `${userId}-txn-001`,
      userId,
      orderId: `${userId}-order-001`,
      type: 'purchase',
      amount: -6.5,
      balanceBefore: balance + 6.5,
      balanceAfter: balance,
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: `${userId}-txn-002`,
      userId,
      orderId: `${userId}-recharge-001`,
      type: 'recharge',
      amount: 500,
      balanceBefore: Math.max(0, balance - 500),
      balanceAfter: balance,
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: `${userId}-txn-003`,
      userId,
      orderId: `${userId}-order-000`,
      type: 'purchase',
      amount: -4,
      balanceBefore: balance + 4,
      balanceAfter: balance,
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ]
}

export default defineEventHandler(async (event) => {
  const { userId, limit } = getQuery(event) as { userId?: string, limit?: string }
  if (!userId) {
    throw createError({ statusCode: 400, statusMessage: 'userId is required' })
  }

  if (isAndinoPrototypeUser(event, userId)) {
    const user = await getAndinoPrototypeUser(event)
    const parsedLimit = Number(limit)
    const transactions = buildMockHistory(userId, user.balance)
    return Number.isFinite(parsedLimit) && parsedLimit > 0
      ? transactions.slice(0, parsedLimit)
      : transactions
  }

  const faceRecord = (await readFaceRecords()).find(record => record.userId === userId)
  const seedUser = seedUsers.find(user => user.id === userId)
  const balance = faceRecord?.balance ?? seedUser?.balance
  if (balance === undefined) {
    throw createError({ statusCode: 404, statusMessage: 'User not found' })
  }

  const parsedLimit = Number(limit)
  const transactions = buildMockHistory(userId, balance)
  return Number.isFinite(parsedLimit) && parsedLimit > 0
    ? transactions.slice(0, parsedLimit)
    : transactions
})
