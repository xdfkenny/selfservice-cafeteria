// AGENT 4 — adminRoutes.integration.test.mjs

import assert from 'node:assert/strict'
import test from 'node:test'
import { extractCookie, requestUrl, startFrontendServer } from './helpers/serverHarness.mjs'

test('admin middleware protects routes and migration dry-run works', async () => {
  const server = await startFrontendServer({ port: 3911 })

  try {
    const unauthenticated = await requestUrl(`${server.baseUrl}/api/admin/users`)
    assert.equal(unauthenticated.status, 401)

    const login = await requestUrl(`${server.baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', pin: '1234' }),
    })
    assert.equal(login.status, 200)

    const cookie = extractCookie(login)
    assert.ok(cookie.includes('admin_session='))

    const authenticatedUsers = await requestUrl(`${server.baseUrl}/api/admin/users`, {
      headers: { cookie },
    })
    assert.equal(authenticatedUsers.status, 200)

    const dryRun = await requestUrl(`${server.baseUrl}/api/admin/faces/migrate/sse?dryRun=true`, {
      headers: { cookie },
    })
    assert.equal(dryRun.status, 200)
    assert.deepEqual(await dryRun.json(), { ok: true })
  } finally {
    await server.stop()
  }
})
