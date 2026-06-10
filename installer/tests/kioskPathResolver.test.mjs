import assert from 'node:assert/strict'
import { join, resolve } from 'node:path'
import test from 'node:test'

const {
  hasKioskRoot,
  resolveKioskLayoutFromOptions,
} = await import('../src/main/kioskPathResolver.ts')

function fakeExists(paths) {
  const normalized = new Set(paths.map((path) => resolve(path)))
  return (path) => normalized.has(resolve(path))
}

function kioskFiles(root) {
  return [
    join(root, 'scripts', 'start-production.mjs'),
    join(root, 'package.json'),
  ]
}

test('hasKioskRoot requires the production startup script and package metadata', () => {
  const root = resolve('C:/kiosk-app')

  assert.equal(hasKioskRoot(root, fakeExists(kioskFiles(root))), true)
  assert.equal(hasKioskRoot(root, fakeExists([join(root, 'package.json')])), false)
})

test('resolveKioskLayoutFromOptions prefers an explicit valid app root and data root', () => {
  const appRoot = resolve('C:/cafeteria/frontend')
  const dataRoot = resolve('D:/cafeteria-data')

  const layout = resolveKioskLayoutFromOptions({
    appPath: resolve('C:/launcher/resources/app.asar'),
    cwd: resolve('C:/cafeteria'),
    env: {
      KIOSK_ROOT: `  ${appRoot}  `,
      KIOSK_DATA_ROOT: dataRoot,
      NITRO_PORT: '4310',
    },
    exists: fakeExists(kioskFiles(appRoot)),
    resourcesPath: resolve('C:/launcher/resources'),
    userDataPath: resolve('C:/Users/test/AppData/Roaming/Kiosk'),
  })

  assert.equal(layout.appRoot, appRoot)
  assert.equal(layout.dataRoot, dataRoot)
  assert.equal(layout.insightFaceRoot, join(appRoot, 'models', 'insightface'))
  assert.equal(layout.isPackagedResource, false)
  assert.equal(layout.nodeEntry, join(appRoot, 'scripts', 'start-production.mjs'))
  assert.equal(layout.firstRunInstall, join(appRoot, 'scripts', 'first-run-install.mjs'))
  assert.equal(layout.pythonRuntimeRoot, join(appRoot, 'runtimes', 'python', 'base'))
  assert.equal(layout.launchUrl, 'http://localhost:4310')
})

test('resolveKioskLayoutFromOptions falls back to packaged resources before cwd probes', () => {
  const packagedRoot = resolve('C:/launcher/resources/kiosk')
  const cwdRoot = resolve('C:/workspace/frontend')

  const layout = resolveKioskLayoutFromOptions({
    appPath: resolve('C:/launcher/resources/app.asar'),
    cwd: resolve('C:/workspace'),
    env: { PORT: '4100' },
    exists: fakeExists([...kioskFiles(packagedRoot), ...kioskFiles(cwdRoot)]),
    resourcesPath: resolve('C:/launcher/resources'),
    userDataPath: resolve('C:/Users/test/AppData/Roaming/Kiosk'),
  })

  assert.equal(layout.appRoot, packagedRoot)
  assert.equal(layout.dataRoot, join(resolve('C:/Users/test/AppData/Roaming/Kiosk'), 'runtime'))
  assert.equal(layout.insightFaceRoot, join(packagedRoot, 'models', 'insightface'))
  assert.equal(layout.isPackagedResource, true)
  assert.equal(layout.pythonRuntimeRoot, join(packagedRoot, 'runtimes', 'python', 'base'))
  assert.equal(layout.smokeTest, join(resolve('C:/launcher/resources/app.asar'), '..', 'scripts', 'smoke-test.ps1'))
  assert.equal(layout.launchUrl, 'http://localhost:4100')
})

test('resolveKioskLayoutFromOptions honors an explicit InsightFace model root', () => {
  const appRoot = resolve('C:/cafeteria/frontend')
  const insightFaceRoot = resolve('D:/cafeteria-models/insightface')

  const layout = resolveKioskLayoutFromOptions({
    appPath: resolve('C:/launcher/resources/app.asar'),
    cwd: resolve('C:/cafeteria'),
    env: {
      KIOSK_ROOT: appRoot,
      KIOSK_INSIGHTFACE_ROOT: insightFaceRoot,
    },
    exists: fakeExists(kioskFiles(appRoot)),
    resourcesPath: resolve('C:/launcher/resources'),
    userDataPath: resolve('C:/Users/test/AppData/Roaming/Kiosk'),
  })

  assert.equal(layout.appRoot, appRoot)
  assert.equal(layout.insightFaceRoot, insightFaceRoot)
  assert.equal(layout.isPackagedResource, false)
})
