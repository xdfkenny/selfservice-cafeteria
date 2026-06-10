import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, normalize } from 'node:path'
import test from 'node:test'

const {
  resolveKioskPath,
  resolveKioskRoot,
  resolveKioskDataRoot,
} = await import('../server/utils/runtimePaths.ts?runtimePathsTests')

function withEnv(overrides, fn) {
  const previous = new Map()
  for (const key of Object.keys(overrides)) {
    previous.set(key, process.env[key])
    if (overrides[key] === undefined) {
      delete process.env[key]
    } else {
      process.env[key] = overrides[key]
    }
  }

  try {
    return fn()
  } finally {
    for (const [key, value] of previous) {
      if (value === undefined) {
        delete process.env[key]
      } else {
        process.env[key] = value
      }
    }
  }
}

test('resolveKioskPath routes mutable data through KIOSK_DATA_ROOT', async () => {
  const appRoot = await mkdtemp(join(tmpdir(), 'kiosk-app-root-'))
  const dataRoot = await mkdtemp(join(tmpdir(), 'kiosk-data-root-'))

  withEnv({ KIOSK_ROOT: appRoot, KIOSK_DATA_ROOT: dataRoot }, () => {
    assert.equal(resolveKioskRoot(), normalize(appRoot))
    assert.equal(resolveKioskDataRoot(), normalize(dataRoot))
    assert.equal(resolveKioskPath('nuxt.config.ts'), normalize(join(appRoot, 'nuxt.config.ts')))
    assert.equal(resolveKioskPath('data', 'orders.json'), normalize(join(dataRoot, 'data', 'orders.json')))
    assert.equal(resolveKioskPath('server', 'data', 'faces.json'), normalize(join(dataRoot, 'server', 'data', 'faces.json')))
    assert.equal(resolveKioskPath('server', 'python', 'face_service.py'), normalize(join(appRoot, 'server', 'python', 'face_service.py')))
  })
})

test('resolveKioskPath rejects paths that escape the selected root', async () => {
  const appRoot = await mkdtemp(join(tmpdir(), 'kiosk-app-root-'))

  withEnv({ KIOSK_ROOT: appRoot, KIOSK_DATA_ROOT: undefined }, () => {
    assert.throws(
      () => resolveKioskPath('..'),
      /Path traversal detected/,
    )
  })
})

test('resolveKioskPath rejects absolute and empty path segments', async () => {
  const appRoot = await mkdtemp(join(tmpdir(), 'kiosk-app-root-'))

  withEnv({ KIOSK_ROOT: appRoot, KIOSK_DATA_ROOT: undefined }, () => {
    assert.throws(
      () => resolveKioskPath('data', join(appRoot, 'orders.json')),
      /Path traversal detected/,
    )

    assert.throws(
      () => resolveKioskPath('data', ''),
      /Path segment must not be empty/,
    )
  })
})

test('resolveKioskRoot rejects relative traversal in KIOSK_ROOT', () => {
  withEnv({ KIOSK_ROOT: '..\\outside', KIOSK_DATA_ROOT: undefined }, () => {
    assert.throws(
      () => resolveKioskRoot(),
      /KIOSK_ROOT contains path traversal characters/,
    )
  })
})
