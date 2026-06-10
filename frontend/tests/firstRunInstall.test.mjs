import assert from 'node:assert/strict'
import { join, resolve } from 'node:path'
import test from 'node:test'

const {
  getInsightFaceModelDir,
  getInsightFaceModelStatus,
  getInsightFaceRoot,
  hasBundledServerNodeModules,
  hasInstalledNodeModules,
} = await import('../scripts/first-run-install.mjs')

function fakeExists(paths) {
  const normalized = new Set(paths.map((path) => resolve(path)))
  return (path) => normalized.has(resolve(path))
}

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

test('first-run install treats bundled Nitro server modules as current Node dependencies', () => {
  const root = resolve('C:/cafeteria/kiosk')

  assert.equal(
    hasBundledServerNodeModules(root, fakeExists([join(root, '.output', 'server', 'node_modules')])),
    true,
  )
  assert.equal(
    hasBundledServerNodeModules(root, fakeExists([join(root, 'server', '.output', 'server', 'node_modules')])),
    true,
  )
  assert.equal(hasBundledServerNodeModules(root, fakeExists([])), false)
})

test('first-run install detects full source node_modules only with pnpm metadata', () => {
  const root = resolve('C:/cafeteria/frontend')

  assert.equal(
    hasInstalledNodeModules(root, fakeExists([
      join(root, 'node_modules'),
      join(root, 'node_modules', '.modules.yaml'),
    ])),
    true,
  )
  assert.equal(hasInstalledNodeModules(root, fakeExists([join(root, 'node_modules')])), false)
})

test('first-run install resolves and verifies the packaged InsightFace model cache', () => {
  const root = resolve('C:/cafeteria/kiosk')
  const modelRoot = join(root, 'models', 'insightface')
  const modelDir = join(modelRoot, 'models', 'buffalo_l')

  withEnv({ KIOSK_INSIGHTFACE_ROOT: undefined }, () => {
    assert.equal(getInsightFaceRoot(root), modelRoot)
    assert.equal(getInsightFaceModelDir(root), modelDir)

    const ready = getInsightFaceModelStatus(root, fakeExists([
      join(modelDir, 'det_10g.onnx'),
      join(modelDir, 'w600k_r50.onnx'),
    ]))
    assert.equal(ready.ready, true)
    assert.deepEqual(ready.missingFiles, [])

    const missing = getInsightFaceModelStatus(root, fakeExists([join(modelDir, 'det_10g.onnx')]))
    assert.equal(missing.ready, false)
    assert.deepEqual(missing.missingFiles, ['w600k_r50.onnx'])
  })
})

test('first-run install honors an explicit InsightFace cache root', () => {
  const root = resolve('C:/cafeteria/kiosk')
  const override = resolve('D:/face-model-cache')

  withEnv({ KIOSK_INSIGHTFACE_ROOT: override }, () => {
    assert.equal(getInsightFaceRoot(root), override)
    assert.equal(getInsightFaceModelDir(root), join(override, 'models', 'buffalo_l'))
  })
})
