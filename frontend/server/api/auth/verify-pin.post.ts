import { verifyUserPin } from '../../utils/pinAuth'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ userId?: string; pin?: string }>(event)
  if (!body.userId || !body.pin) {
    throw createError({ statusCode: 400, statusMessage: 'userId and pin are required' })
  }

  const result = await verifyUserPin(event, body.userId, body.pin)
  if (!result.valid && result.locked) {
    throw createError({
      statusCode: 429,
      statusMessage: 'PIN verification is temporarily locked',
      data: result,
    })
  }

  return result
})
