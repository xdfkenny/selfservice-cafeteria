import { defineEventHandler, createError } from 'h3'
import { getMockTransactions } from '../../../mocks/transactions'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const { userId, limit: limitStr } = query as { userId: string; limit?: string }

  if (!userId) {
    throw createError({ statusCode: 400, statusMessage: 'Bad Request' })
  }

  const limit = limitStr ? parseInt(limitStr, 10) : 20
  const transactions = getMockTransactions()
    .filter(t => t.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit)

  return transactions
})
