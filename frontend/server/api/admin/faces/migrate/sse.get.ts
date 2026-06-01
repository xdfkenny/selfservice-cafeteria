import { readFaceRecords, upsertFaceRecord } from '../../../../utils/faceDb'
import { acquireAdminFaceMigration, assertAdminFaceMigrationAllowed } from '../../../../utils/adminSecurityThrottle'
import { runPythonFaceTool } from '../../../../utils/facePython'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  if (query.dryRun === 'true') {
    assertAdminFaceMigrationAllowed(event)
    return { ok: true }
  }

  const releaseMigration = acquireAdminFaceMigration(event)

  setHeader(event, 'Content-Type', 'text/event-stream')
  setHeader(event, 'Cache-Control', 'no-cache')
  setHeader(event, 'Connection', 'keep-alive')
  setHeader(event, 'X-Accel-Buffering', 'no')

  const res = event.node.res
  res.write(':ok\n\n')

  try {
    const records = await readFaceRecords()
    const targets = records.filter(r => r.engine !== 'arcface_buffalo_l')

    let successCount = 0
    let failCount = 0

    for (let i = 0; i < targets.length; i++) {
      const r = targets[i]
      let wasError = false
      try {
        if (r.imagePreview) {
          const encoded = await runPythonFaceTool({ command: 'encode', imageData: r.imagePreview })
          if (encoded?.descriptor?.length) {
            await upsertFaceRecord({
              userId: r.userId,
              name: r.name,
              grade: r.grade,
              imagePreview: r.imagePreview,
              descriptor: encoded.descriptor,
              engine: 'arcface_buffalo_l',
            })
          }
        }
      } catch {
        wasError = true
      }

      if (wasError) { failCount++ } else { successCount++ }

      const percent = Math.round(((i + 1) / targets.length) * 100)
      res.write(`event: progress\ndata: ${JSON.stringify({
        percent,
        currentStudent: r.name,
        currentIndex: i + 1,
        total: targets.length,
        successCount,
        failCount,
      })}\n\n`)
    }

    res.write('event: complete\ndata: {}\n\n')
    res.end()
  } finally {
    releaseMigration()
  }
})
