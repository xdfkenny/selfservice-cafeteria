import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

const {
  AtomicWriteError,
  atomicReadJson,
  atomicWriteJson,
} = await import('../server/utils/atomicWrite.ts?atomicWriteTests')

test('atomicReadJson restores readable backup when primary JSON is corrupt', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'kiosk-atomic-'))
  const filePath = join(dir, 'state.json')

  await writeFile(filePath, '{bad json', 'utf-8')
  await writeFile(`${filePath}.bak`, JSON.stringify([{ id: 'backup' }]), 'utf-8')

  const state = await atomicReadJson(filePath, () => [])
  assert.deepEqual(state, [{ id: 'backup' }])
})

test('atomicReadJson throws on corrupt JSON when no backup can recover it', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'kiosk-atomic-'))
  const filePath = join(dir, 'state.json')

  await writeFile(filePath, '{bad json', 'utf-8')

  await assert.rejects(
    () => atomicReadJson(filePath, () => []),
    AtomicWriteError,
  )
})

test('atomicWriteJson creates a backup of the previous state', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'kiosk-atomic-'))
  const filePath = join(dir, 'state.json')

  await atomicWriteJson(filePath, [{ id: 'first' }])
  await atomicWriteJson(filePath, [{ id: 'second' }])

  const backup = await atomicReadJson(`${filePath}.bak`, () => [])
  assert.deepEqual(backup, [{ id: 'first' }])
})
