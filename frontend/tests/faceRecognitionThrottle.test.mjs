// AGENT 4 — faceRecognitionThrottle.test.mjs

import assert from 'node:assert/strict'
import test from 'node:test'
import { createMockEvent, getRetryAfter, installH3Mocks } from './helpers/h3Mocks.mjs'

installH3Mocks()

const { assertFaceRecognitionAllowed } = await import('../server/utils/faceRecognitionThrottle.ts?faceRecognitionThrottleTests')

function captureError(fn) {
  try {
    fn()
  } catch (error) {
    return error
  }

  assert.fail('Expected function to throw')
}

test('face recognition cooldown applies immediately', () => {
  const event = createMockEvent({ ip: '10.0.0.40' })

  assert.doesNotThrow(() => assertFaceRecognitionAllowed(event))

  const error = captureError(() => assertFaceRecognitionAllowed(event))

  assert.equal(error.statusCode, 429)
  assert.equal(error.data?.code, 'FACE_RECOGNITION_COOLDOWN')
  assert.ok((getRetryAfter(event) || 0) >= 1)
})
