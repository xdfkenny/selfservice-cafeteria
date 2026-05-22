import { defineEventHandler, createError } from 'h3'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  if (!body?.token) {
    throw createError({ statusCode: 400, statusMessage: 'Bad Request' })
  }
  return { success: true }
})
