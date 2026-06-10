import { verifyUserPin } from '../../utils/pinAuth'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ userId?: string; pin?: string }>(event)
  if (!body.userId || !body.pin) {
    throw createError({ statusCode: 400, statusMessage: 'userId and pin are required' })
  }

  const userId = String(body.userId).trim()
  const pin = String(body.pin).trim()

  if (!userId || !pin) {
    throw createError({ statusCode: 400, statusMessage: 'userId and pin must not be empty' })
  }

  if (pin.length < 4 || pin.length > 8) {
    throw createError({ statusCode: 400, statusMessage: 'PIN must be between 4 and 8 characters' })
  }

  const result = await verifyUserPin(event, userId, pin)
  if (!result.valid && result.locked) {
    throw createError({
      statusCode: 429,
      statusMessage: 'PIN verification is temporarily locked',
      data: result,
    })
  }

  return result
})
