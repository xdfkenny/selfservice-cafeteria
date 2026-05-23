import { readFaceRecords } from '../../../utils/faceDb'

export default defineEventHandler(async () => {
  const records = await readFaceRecords()
  return {
    faces: records.map(({ pinHash, descriptor, ...record }) => ({
      ...record,
      descriptorLength: descriptor.length,
      hasPin: Boolean(pinHash),
    })),
  }
})
