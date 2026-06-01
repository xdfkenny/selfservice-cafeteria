import { runPythonFaceTool } from '../../../utils/facePython'
import { assertAdminFaceEncodeAllowed } from '../../../utils/adminSecurityThrottle'
import { readFaceRecords, upsertFaceRecord } from '../../../utils/faceDb'

interface UpdateFaceBody {
  name?: string
  grade?: string
  pin?: string
  balance?: number
  imageData?: string
  descriptor?: number[]
}

function isValidPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin)
}

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Face ID is required' })
  }

  const body = await readBody<UpdateFaceBody>(event)
  if (!body.name || !body.grade) {
    throw createError({ statusCode: 400, statusMessage: 'name and grade are required' })
  }

  if (body.pin !== undefined && body.pin !== '' && !isValidPin(body.pin)) {
    throw createError({ statusCode: 400, statusMessage: 'PIN must be 4-6 digits' })
  }

  const records = await readFaceRecords()
  const existing = records.find(r => r.id === id || r.userId === id)
  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Face not found' })
  }

  let descriptor: number[] | undefined
  let engine: string | undefined

  if (body.imageData || body.descriptor?.length) {
    assertAdminFaceEncodeAllowed(event)

    const encoded = await runPythonFaceTool({
      command: 'encode',
      imageData: body.imageData,
      descriptor: body.descriptor,
    })
    if (!encoded.descriptor?.length) {
      throw createError({ statusCode: 422, statusMessage: 'No face descriptor could be created' })
    }
    descriptor = encoded.descriptor
    engine = encoded.engine || 'python'
  }

  const record = await upsertFaceRecord({
    userId: existing.userId,
    name: body.name,
    grade: body.grade,
    pin: body.pin,
    balance: body.balance,
    imagePreview: body.imageData,
    descriptor: descriptor || existing.descriptor,
    engine: engine || 'api-update',
  })

  const { pinHash, descriptor: desc, ...safeRecord } = record
  return {
    face: {
      ...safeRecord,
      descriptorLength: desc.length,
      hasPin: Boolean(pinHash),
    },
  }
})
