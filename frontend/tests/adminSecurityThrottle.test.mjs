// AGENT 4 — adminSecurityThrottle.test.mjs

import assert from 'node:assert/strict'
import test from 'node:test'
import { createMockEvent, getRetryAfter, installH3Mocks } from './helpers/h3Mocks.mjs'

installH3Mocks()

const {
  acquireAdminFaceMigration,
  assertAdminFaceDeleteAllowed,
  assertAdminFaceEncodeAllowed,
  assertAdminFaceListAllowed,
  assertAdminFaceMigrationAllowed,
  assertAdminLoginAllowed,
  clearAdminLoginThrottle,
  recordFailedAdminLogin,
} = await import('../server/utils/adminSecurityThrottle.ts?adminSecurityThrottleTests')

function captureError(fn) {
  try {
    fn()
  } catch (error) {
    return error
  }

  assert.fail('Expected function to throw')
}

test('admin login locks after five failed attempts', () => {
  const event = createMockEvent({ ip: '10.0.0.10' })

  assert.doesNotThrow(() => assertAdminLoginAllowed(event))

  for (let index = 0; index < 4; index++) {
    assert.doesNotThrow(() => recordFailedAdminLogin(event))
  }

  const error = captureError(() => recordFailedAdminLogin(event))

  assert.equal(error.statusCode, 429)
  assert.equal(error.data?.code, 'ADMIN_LOGIN_LOCKED')
  assert.ok((getRetryAfter(event) || 0) >= 1)

  clearAdminLoginThrottle(event)
  assert.doesNotThrow(() => assertAdminLoginAllowed(event))
})

test('admin face throttles apply immediate cooldowns', () => {
  const encodeEvent = createMockEvent({ ip: '10.0.0.20', adminUsername: 'admin' })
  assert.doesNotThrow(() => assertAdminFaceEncodeAllowed(encodeEvent))
  const encodeError = captureError(() => assertAdminFaceEncodeAllowed(encodeEvent))
  assert.equal(encodeError.data?.code, 'ADMIN_FACE_ENCODE_COOLDOWN')

  const listEvent = createMockEvent({ ip: '10.0.0.21', adminUsername: 'admin' })
  assert.doesNotThrow(() => assertAdminFaceListAllowed(listEvent))
  const listError = captureError(() => assertAdminFaceListAllowed(listEvent))
  assert.equal(listError.data?.code, 'ADMIN_FACE_LIST_COOLDOWN')

  const deleteEvent = createMockEvent({ ip: '10.0.0.22', adminUsername: 'admin' })
  assert.doesNotThrow(() => assertAdminFaceDeleteAllowed(deleteEvent))
  const deleteError = captureError(() => assertAdminFaceDeleteAllowed(deleteEvent))
  assert.equal(deleteError.data?.code, 'ADMIN_FACE_DELETE_COOLDOWN')
})

test('admin face migration blocks concurrent and cooldown re-entry', () => {
  const firstEvent = createMockEvent({ ip: '10.0.0.30', adminUsername: 'admin' })
  const secondEvent = createMockEvent({ ip: '10.0.0.31', adminUsername: 'admin' })

  const releaseMigration = acquireAdminFaceMigration(firstEvent)

  const runningError = captureError(() => assertAdminFaceMigrationAllowed(secondEvent))
  assert.equal(runningError.data?.code, 'ADMIN_FACE_MIGRATION_RUNNING')

  releaseMigration()

  const cooldownError = captureError(() => assertAdminFaceMigrationAllowed(secondEvent))
  assert.equal(cooldownError.data?.code, 'ADMIN_FACE_MIGRATION_COOLDOWN')
})
