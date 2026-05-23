import { faceRecordToUser, readFaceRecords } from '../../utils/faceDb'
import { seedUsers } from '../../utils/mockUsers'

export default defineEventHandler(async (event) => {
  const { userId } = getQuery(event) as { userId?: string }
  if (!userId) {
    throw createError({ statusCode: 400, statusMessage: 'userId is required' })
  }

  const faceRecord = (await readFaceRecords()).find(record => record.userId === userId)
  const user = faceRecord ? faceRecordToUser(faceRecord) : seedUsers.find(candidate => candidate.id === userId)
  if (!user) {
    throw createError({ statusCode: 404, statusMessage: 'User not found' })
  }

  return {
    ...user,
    pinHash: '',
  }
})
