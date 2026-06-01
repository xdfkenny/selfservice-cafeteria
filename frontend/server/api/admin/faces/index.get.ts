import { assertAdminFaceListAllowed } from '../../../utils/adminSecurityThrottle'
import { readFaceRecords } from '../../../utils/faceDb'

export default defineEventHandler(async (event) => {
  assertAdminFaceListAllowed(event)

  const records = await readFaceRecords()
  return {
    faces: records.map(({ pinHash, descriptor, ...record }) => ({
      ...record,
      descriptorLength: descriptor.length,
      hasPin: Boolean(pinHash),
    })),
  }
})
