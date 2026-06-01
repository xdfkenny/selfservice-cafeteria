// AGENT 4 — securityRoutes.integration.test.mjs

import assert from 'node:assert/strict'
import { createHash, createHmac } from 'node:crypto'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { startFrontendServer } from './helpers/serverHarness.mjs'

function hashPin(pin) {
  return `sha256:${createHash('sha256').update(pin).digest('hex')}`
}

function generateP2PToken(secret) {
  const window = Math.floor(Date.now() / 30000)
  return createHmac('sha256', secret).update(String(window)).digest('hex')
}

test('public PIN and P2P routes enforce server-side security controls', async () => {
  const p2pSecret = '1234567890abcdef'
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
    const firstPinFailure = await fetch(`${server.baseUrl}/api/auth/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 'pin-user', pin: '0000' }),
    })
    assert.equal(firstPinFailure.status, 200)
    assert.equal((await firstPinFailure.json()).remainingAttempts, 2)

    await fetch(`${server.baseUrl}/api/auth/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 'pin-user', pin: '1111' }),
    })

    const locked = await fetch(`${server.baseUrl}/api/auth/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 'pin-user', pin: '2222' }),
    })
    assert.equal(locked.status, 429)

    const blockedValidPin = await fetch(`${server.baseUrl}/api/auth/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 'pin-user', pin: '2468' }),
    })
    assert.equal(blockedValidPin.status, 429)

    const missingP2PToken = await fetch(`${server.baseUrl}/api/p2p/products`)
    assert.equal(missingP2PToken.status, 401)

    const validP2PToken = await fetch(`${server.baseUrl}/api/p2p/products`, {
      headers: { 'X-P2P-Token': generateP2PToken(p2pSecret) },
    })
    assert.equal(validP2PToken.status, 204)
  } finally {
    await server.stop()
    await rm(kioskRoot, { recursive: true, force: true })
  }
})
