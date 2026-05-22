import { defineEventHandler, createError } from 'h3'
import { getMockUsers } from '../../../mocks/users'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const { userId } = query as { userId: string }

  if (!userId) {
    throw createError({ statusCode: 400, statusMessage: 'Bad Request' })
  }

  const user = getMockUsers().find(u => u.id === userId)
  if (!user) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' })
  }

  const { pinHash, faceDescriptor, ...safeUser } = user
  return safeUser
})
