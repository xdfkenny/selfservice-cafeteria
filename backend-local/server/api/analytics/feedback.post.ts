import { defineEventHandler, createError } from 'h3'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  if (!body?.userId || !body?.feedback || body?.rating == null) {
    throw createError({ statusCode: 400, statusMessage: 'Bad Request' })
  }

  return { success: true }
})
