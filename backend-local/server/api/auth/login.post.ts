import { defineEventHandler, createError } from 'h3'
import { getMockUsers } from '../../../mocks/users'

function euclideanDistance(a: number[], b: number[]): number {
  let sum = 0
  const len = Math.min(a.length, b.length)
  for (let i = 0; i < len; i++) {
    sum += (a[i] - b[i]) ** 2
  }
  return Math.sqrt(sum)
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  if (!body?.pin) {
    throw createError({ statusCode: 400, statusMessage: 'Bad Request' })
  }

  const { faceDescriptor, pin } = body as { faceDescriptor?: number[]; pin: string }
  const hashedPin = `hashed_${pin}`
  const users = getMockUsers()

  let matchedUser = users.find(u => u.pinHash === hashedPin)

  if (!matchedUser && faceDescriptor && Array.isArray(faceDescriptor) && faceDescriptor.length > 0) {
    matchedUser = users.find(u => {
      const fd = u.faceDescriptor instanceof Float32Array ? Array.from(u.faceDescriptor) : u.faceDescriptor
      return euclideanDistance(faceDescriptor, fd as number[]) < 0.5
    })
  }

  if (!matchedUser) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }

  const expiresAt = new Date(Date.now() + 86400000).toISOString()
  const token = `token_${matchedUser.id}_${Date.now()}_${Math.random().toString(36).slice(2)}`

  return { token, userId: matchedUser.id, expiresAt }
})
