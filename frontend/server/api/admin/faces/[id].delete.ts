import { assertAdminFaceDeleteAllowed } from '../../../utils/adminSecurityThrottle'
import { readFaceRecords, serialized, writeFaceRecords } from '../../../utils/faceDb'

export default defineEventHandler(async (event) => {
  assertAdminFaceDeleteAllowed(event)

  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Face ID is required' })
  }

  return serialized(async () => {
    const records = await readFaceRecords()
    const index = records.findIndex(r => r.id === id || r.userId === id)
    if (index < 0) {
      throw createError({ statusCode: 404, statusMessage: 'Face not found' })
    }

    records.splice(index, 1)
    await writeFaceRecords(records)

    return { success: true }
  })
})
