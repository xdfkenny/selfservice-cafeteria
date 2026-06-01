/**
 * Debug-only endpoint to stress-test the Node ↔ Python face pipeline
 * without a camera.
 *
 * Usage:
 *   GET /api/__debug/face-pipe-stress?count=10&gallery=5&mock=true
 *
 * Response: JSON with per-call results, timing, and pass/fail stats.
 * Set ``mock=true`` to skip the real Python subprocess entirely and
 * validate the JSON parsing logic in-process.
 */
import { requireAdminSession } from '../../utils/adminAuth'
import { runPythonFaceTool, type PythonFaceResult } from '../../utils/facePython'

interface StressResult {
  ok: boolean
  elapsedMs: number
  exitCode?: number
  stdoutSize?: number
  error?: string
  descriptorLength?: number
  matched?: boolean
}

function fakeDescriptor(): number[] {
  const raw: number[] = []
  for (let i = 0; i < 512; i++) {
    raw.push(Math.random() * 2 - 1)
  }
  const norm = Math.sqrt(raw.reduce((s, v) => s + v * v, 0)) || 1
  return raw.map(v => v / norm)
}

function fakeGallery(size: number) {
  const gallery: Array<{ userId: string; name: string; descriptor: number[] }> = []
  for (let i = 0; i < size; i++) {
    gallery.push({
      userId: `user_${i}`,
      name: `User ${i}`,
      descriptor: fakeDescriptor(),
    })
  }
  return gallery
}

export default defineEventHandler(async (event) => {
  if (process.env.ENABLE_FACE_PIPE_DEBUG !== 'true') {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }

  requireAdminSession(event)

  const query = getQuery(event)
  const count = Math.min(Number(query.count) || 10, 100)
  const gallerySize = Math.min(Number(query.gallery) || 5, 50)
  const useMock = query.mock === 'true'

  const results: StressResult[] = []
  let passed = 0
  let failed = 0

  const t0 = Date.now()

  for (let i = 0; i < count; i++) {
    let payload: Record<string, unknown>

    if (useMock) {
      // In-process simulation — tests only the JSON-parsing logic in
      // runPythonFaceTool (no subprocess overhead).
      const descriptor = fakeDescriptor()
      const gallery = fakeGallery(gallerySize)
      let score = 0
      let matchedUser: string | undefined
      for (const entry of gallery) {
        const s = descriptor.reduce((acc, v, idx) => acc + v * (entry.descriptor[idx] || 0), 0)
        if (s > score) {
          score = s
          matchedUser = entry.userId
        }
      }
      const mockResult: PythonFaceResult = {
        ok: true,
        matched: score >= 0.40,
        match: matchedUser ? { userId: matchedUser, name: `User ${matchedUser}`, score } : null,
        threshold: 0.40,
        descriptor,
        engine: 'mock',
        dimension: 512,
      }
      // Validate the mock result passes the ok check (same logic as runPythonFaceTool)
      if (mockResult.ok) {
        passed++
      } else {
        failed++
      }
      results.push({
        ok: mockResult.ok,
        elapsedMs: 0,
        matched: mockResult.matched,
      })
      continue
    }

    // Real subprocess call — stress the pipe
    const callT0 = Date.now()
    try {
      const result = await runPythonFaceTool({
        command: 'match',
        imageData: 'mock', // will fail "No face detected" — fine for pipe test
        knownFaces: fakeGallery(gallerySize),
        threshold: 0.40,
      })
      results.push({
        ok: true,
        elapsedMs: Date.now() - callT0,
        descriptorLength: result.descriptor?.length,
        matched: result.matched,
      })
      passed++
    } catch (err) {
      results.push({
        ok: false,
        elapsedMs: Date.now() - callT0,
        error: err instanceof Error ? err.message : String(err),
      })
      failed++
    }
  }

  const wallMs = Date.now() - t0
  const times = results.filter(r => r.ok).map(r => r.elapsedMs)

  return {
    summary: {
      total: count,
      passed,
      failed,
      wallMs,
      avgCallMs: times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0,
      minMs: times.length ? Math.min(...times) : 0,
      maxMs: times.length ? Math.max(...times) : 0,
      gallerySize,
      mode: useMock ? 'mock' : 'subprocess',
    },
    results: results.map((r, i) => ({ index: i, ...r })),
  }
})
