import { readFaceRecords } from '../../utils/faceDb'
import { seedUsers } from '../../utils/mockUsers'
import { getAndinoPrototypeUser, isAndinoPrototypeUser } from '../../utils/andino'

export default defineEventHandler(async (event) => {
  const { userId } = getQuery(event) as { userId?: string }
  if (!userId) {
    throw createError({ statusCode: 400, statusMessage: 'userId is required' })
  }

  if (isAndinoPrototypeUser(event, userId)) {
    const user = await getAndinoPrototypeUser(event)
    return { balance: user.balance }
  }

  const faceRecord = (await readFaceRecords()).find(record => record.userId === userId)
  const mockUser = seedUsers.find(user => user.id === userId)
  const balance = faceRecord?.balance ?? mockUser?.balance
  if (balance === undefined) {
    throw createError({ statusCode: 404, statusMessage: 'User not found' })
  }

  return { balance }
})
