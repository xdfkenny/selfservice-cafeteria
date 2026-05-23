import { runPythonFaceTool } from '../../../utils/facePython'
import { upsertFaceRecord } from '../../../utils/faceDb'

interface EnrollFaceBody {
  userId?: string
  name?: string
  grade?: string
  pin?: string
  balance?: number
  imageData?: string
  descriptor?: number[]
}

export default defineEventHandler(async (event) => {
  const body = await readBody<EnrollFaceBody>(event)
  if (!body.userId || !body.name || !body.grade) {
    throw createError({ statusCode: 400, statusMessage: 'userId, name, and grade are required' })
  }

  if (!body.imageData && !body.descriptor?.length) {
    throw createError({ statusCode: 400, statusMessage: 'imageData or descriptor is required' })
  }

  const encoded = await runPythonFaceTool({
    command: 'encode',
    imageData: body.imageData,
    descriptor: body.descriptor,
  })

  if (!encoded.descriptor?.length) {
    throw createError({ statusCode: 422, statusMessage: 'No face descriptor could be created' })
  }

  const record = await upsertFaceRecord({
    userId: body.userId,
    name: body.name,
    grade: body.grade,
    pin: body.pin,
    balance: body.balance,
    imagePreview: body.imageData,
    descriptor: encoded.descriptor,
    engine: encoded.engine || 'python',
  })

  const { pinHash, descriptor, ...safeRecord } = record
  return {
    face: {
      ...safeRecord,
      descriptorLength: descriptor.length,
      hasPin: Boolean(pinHash),
    },
  }
})
