import { defineEventHandler, createError } from 'h3'
import { getMockUsers } from '../../../mocks/users'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  if (!body?.userId || !body?.pin) {
    throw createError({ statusCode: 400, statusMessage: 'Bad Request' })
  }

  const { userId, pin } = body as { userId: string; pin: string }
  const user = getMockUsers().find(u => u.id === userId)

  return { valid: user ? user.pinHash === `hashed_${pin}` : false }
})
