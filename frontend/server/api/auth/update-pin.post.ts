import { isAndinoPrototypeUser } from '../../utils/andino'
import { updateFaceRecordPin } from '../../utils/faceDb'
import { verifyUserPin } from '../../utils/pinAuth'

interface UpdatePinBody {
  userId?: string
  currentPin?: string
  newPin?: string
}

function isValidPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin)
}

export default defineEventHandler(async (event) => {
  const body = await readBody<UpdatePinBody>(event)
  const userId = String(body.userId || '').trim()
  const currentPin = String(body.currentPin || '').trim()
  const newPin = String(body.newPin || '').trim()

  if (!userId || !currentPin || !newPin) {
    throw createError({ statusCode: 400, statusMessage: 'userId, currentPin, and newPin are required' })
  }

  if (!isValidPin(newPin)) {
    throw createError({ statusCode: 400, statusMessage: 'PIN must be 4-6 digits' })
  }

  if (isAndinoPrototypeUser(event, userId)) {
    throw createError({ statusCode: 400, statusMessage: 'Prototype users cannot update PINs here' })
  }

  const verification = await verifyUserPin(event, userId, currentPin)
  if (!verification.valid) {
    throw createError({
      statusCode: verification.locked ? 429 : 401,
      statusMessage: verification.locked ? 'PIN verification is temporarily locked' : 'Current PIN is incorrect',
      data: verification,
    })
  }

  await updateFaceRecordPin(userId, newPin)

  return { ok: true }
})
