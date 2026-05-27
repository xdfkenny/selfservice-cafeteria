import { readFaceRecords } from '../../utils/faceDb'
import { seedUsers } from '../../utils/mockUsers'
import { hashPin } from '../../utils/pin'
import { getAndinoPrototypePin, isAndinoPrototypeUser } from '../../utils/andino'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ userId?: string; pin?: string }>(event)
  if (!body.userId || !body.pin) {
    throw createError({ statusCode: 400, statusMessage: 'userId and pin are required' })
  }

  if (isAndinoPrototypeUser(event, body.userId)) {
    const prototypePin = getAndinoPrototypePin(event)
    if (!prototypePin) {
      throw createError({ statusCode: 500, statusMessage: 'ANDINO_PROTOTYPE_PIN is not configured' })
    }
    return { valid: body.pin === prototypePin }
  }

  const faceRecord = (await readFaceRecords()).find(record => record.userId === body.userId)
  const mockUser = seedUsers.find(user => user.id === body.userId)
  const pinHash = faceRecord?.pinHash ?? mockUser?.pinHash

  return {
    valid: pinHash === hashPin(body.pin),
  }
})
