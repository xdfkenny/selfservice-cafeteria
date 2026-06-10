import assert from 'node:assert/strict'
import test from 'node:test'

const {
  createKioskLogger,
  serializeError,
} = await import('../server/utils/logger.ts?loggerTests')

function createMemoryDestination() {
  const lines = []
  return {
    lines,
    write(chunk) {
      lines.push(String(chunk))
    },
  }
}

test('kiosk logger redacts credentials, tokens, secrets, and PIN fields', () => {
  const destination = createMemoryDestination()
  const logger = createKioskLogger(destination)

  logger.info({
    adminCredentials: 'admin:1234',
    adminSessionSecret: 'session-secret',
    andinoAccessToken: 'andino-token',
    p2pSecret: 'p2p-secret',
    req: {
      headers: {
        authorization: 'Bearer auth-token',
        cookie: 'admin_session=cookie-token',
        'x-p2p-token': 'p2p-window-token',
      },
    },
    nested: {
      pin: '1234',
      pinHash: 'pin-hash-value',
      password: 'password-value',
      token: 'nested-token-value',
      secret: 'nested-secret-value',
    },
  }, 'redaction test')

  assert.equal(destination.lines.length, 1)
  const line = destination.lines[0]
  for (const secret of [
    'admin:1234',
    'session-secret',
    'andino-token',
    'p2p-secret',
    'Bearer auth-token',
    'admin_session=cookie-token',
    'p2p-window-token',
    'password-value',
    'nested-token-value',
    'nested-secret-value',
    'pin-hash-value',
  ]) {
    assert.equal(line.includes(secret), false, `${secret} should be redacted`)
  }

  const parsed = JSON.parse(line)
  assert.equal(parsed.adminCredentials, '[redacted]')
  assert.equal(parsed.req.headers.authorization, '[redacted]')
  assert.equal(parsed.req.headers.cookie, '[redacted]')
  assert.equal(parsed.req.headers['x-p2p-token'], '[redacted]')
  assert.equal(parsed.nested.pin, '[redacted]')
  assert.equal(parsed.nested.pinHash, '[redacted]')
  assert.equal(parsed.nested.password, '[redacted]')
  assert.equal(parsed.nested.token, '[redacted]')
  assert.equal(parsed.nested.secret, '[redacted]')
})

test('serializeError keeps cause details without production stack output', () => {
  const previousNodeEnv = process.env.NODE_ENV
  process.env.NODE_ENV = 'production'
  try {
    const cause = new Error('inner failure')
    const error = new Error('outer failure', { cause })
    const serialized = serializeError(error)

    assert.equal(serialized.name, 'Error')
    assert.equal(serialized.message, 'outer failure')
    assert.equal(serialized.stack, undefined)
    assert.equal(serialized.cause.name, 'Error')
    assert.equal(serialized.cause.message, 'inner failure')
  } finally {
    if (previousNodeEnv === undefined) {
      delete process.env.NODE_ENV
    } else {
      process.env.NODE_ENV = previousNodeEnv
    }
  }
})
