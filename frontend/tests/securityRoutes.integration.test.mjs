// AGENT 4 — securityRoutes.integration.test.mjs

import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { requestUrl, startFrontendServer } from './helpers/serverHarness.mjs'
import './helpers/registerSharedAlias.mjs'

function hashPin(pin) {
  return `sha256:${createHash('sha256').update(pin).digest('hex')}`
}

test('public PIN and P2P routes enforce server-side security controls', async () => {
  const p2pSecret = '1234567890abcdef'
  const { generateP2PToken } = await import('../server/utils/p2pAuth.ts?securityRoutesTests')
  const kioskRoot = await mkdtemp(join(tmpdir(), 'kiosk-security-'))
  await mkdir(join(kioskRoot, 'server', 'data'), { recursive: true })
  await writeFile(join(kioskRoot, 'server', 'data', 'faces.json'), JSON.stringify([
    {
      id: 'face-test-pin-user',
      userId: 'pin-user',
      name: 'PIN Test User',
      grade: 'test',
      photo: '/images/avatar-placeholder.svg',
      descriptor: [],
      engine: 'test',
      pinHash: hashPin('2468'),
      balance: 25,
      isSubsidized: false,
      dietaryRestrictions: [],
      allergies: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ], null, 2), 'utf8')

  const server = await startFrontendServer({
    port: 3912,
    env: {
      KIOSK_ROOT: kioskRoot,
      P2P_SHARED_SECRET: p2pSecret,
    },
  })

  try {
    const firstPinFailure = await requestUrl(`${server.baseUrl}/api/auth/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 'pin-user', pin: '0000' }),
    })
    assert.equal(firstPinFailure.status, 200)
    assert.equal((await firstPinFailure.json()).remainingAttempts, 2)

    await requestUrl(`${server.baseUrl}/api/auth/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 'pin-user', pin: '1111' }),
    })

    const locked = await requestUrl(`${server.baseUrl}/api/auth/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 'pin-user', pin: '2222' }),
    })
    assert.equal(locked.status, 429)

    const blockedValidPin = await requestUrl(`${server.baseUrl}/api/auth/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 'pin-user', pin: '2468' }),
    })
    assert.equal(blockedValidPin.status, 429)

    const missingP2PToken = await requestUrl(`${server.baseUrl}/api/p2p/products`)
    assert.equal(missingP2PToken.status, 401)

    const validP2PToken = await requestUrl(`${server.baseUrl}/api/p2p/products`, {
      headers: { 'X-P2P-Token': generateP2PToken(p2pSecret) },
    })
    assert.equal(validP2PToken.status, 204)
  } finally {
    await server.stop()
    await rm(kioskRoot, { recursive: true, force: true })
  }
})
