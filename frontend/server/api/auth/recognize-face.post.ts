import { readFaceRecords } from '../../utils/faceDb'
import { assertFaceRecognitionAllowed } from '../../utils/faceRecognitionThrottle'
import { runPythonFaceTool } from '../../utils/facePython'

interface RecognizeFaceBody {
  imageData?: string
  descriptor?: number[]
}

export default defineEventHandler(async (event) => {
  assertFaceRecognitionAllowed(event)

  const body = await readBody<RecognizeFaceBody>(event)
  if (!body.imageData && !body.descriptor?.length) {
    throw createError({ statusCode: 400, statusMessage: 'imageData or descriptor is required' })
  }

  const records = await readFaceRecords()
  if (records.length === 0) {
    throw createError({ statusCode: 404, statusMessage: 'No enrolled faces' })
  }

  const result = await runPythonFaceTool({
    command: 'match',
    imageData: body.imageData,
    descriptor: body.descriptor,
    knownFaces: records.map(record => ({
      userId: record.userId,
      name: record.name,
      descriptor: record.descriptor,
    })),
    threshold: 0.40,
  })

  if (!result.matched || !result.match?.userId) {
    throw createError({ statusCode: 401, statusMessage: 'Face not recognized' })
  }

  const record = records.find(candidate => candidate.userId === result.match?.userId)
  return {
    userId: result.match.userId,
    name: result.match.name,
    score: result.match.score,
    threshold: result.threshold,
    dimension: result.dimension,
    engine: result.engine,
    photo: record?.photo,
  }
})
