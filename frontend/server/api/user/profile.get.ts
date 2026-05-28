import { faceRecordToUser, readFaceRecords } from '../../utils/faceDb'
import { getAndinoPrototypeUser, isAndinoPrototypeUser } from '../../utils/andino'

export default defineEventHandler(async (event) => {
  const { userId } = getQuery(event) as { userId?: string }
  if (!userId) {
    throw createError({ statusCode: 400, statusMessage: 'userId is required' })
  }

  if (isAndinoPrototypeUser(event, userId)) {
    const user = await getAndinoPrototypeUser(event)
    return {
      ...user,
      pinHash: '',
    }
  }

  const faceRecord = (await readFaceRecords()).find(record => record.userId === userId)
  if (!faceRecord) {
    throw createError({ statusCode: 404, statusMessage: 'User not found' })
  }

  return {
    ...faceRecordToUser(faceRecord),
    pinHash: '',
  }
})
