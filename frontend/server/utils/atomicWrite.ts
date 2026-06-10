import { copyFile, mkdir, open, readFile, rename, rm, unlink } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

export class AtomicWriteError extends Error {
  public readonly filePath: string
  public override readonly cause?: unknown

  constructor(message: string, filePath: string, cause?: unknown) {
    super(message)
    this.name = 'AtomicWriteError'
    this.filePath = filePath
    this.cause = cause
  }
}

async function fsyncFile(filePath: string): Promise<void> {
  const handle = await open(filePath, 'r')
  try {
    await handle.sync()
  } finally {
    await handle.close()
  }
}

async function fsyncDirectory(dir: string): Promise<void> {
  try {
    const handle = await open(dir, 'r')
    try {
      await handle.sync()
    } finally {
      await handle.close()
    }
  } catch {
    // Directory fsync is best-effort and not supported on every platform.
  }
}

async function writeDurableText(filePath: string, text: string): Promise<void> {
  const handle = await open(filePath, 'w')
  try {
    await handle.writeFile(text, 'utf-8')
    await handle.sync()
  } finally {
    await handle.close()
  }
}

export async function atomicWriteJson<T>(filePath: string, data: T): Promise<void> {
  const absPath = resolve(filePath)
  const dir = dirname(absPath)
  await mkdir(dir, { recursive: true })

  const tmpPath = `${absPath}.tmp.${Date.now()}.${Math.random().toString(36).slice(2, 8)}`
  const journalPath = `${absPath}.journal`
  const backupPath = `${absPath}.bak`
  const json = `${JSON.stringify(data, null, 2)}\n`

  try {
    await writeDurableText(journalPath, JSON.stringify({
      target: absPath,
      tmp: tmpPath,
      backup: backupPath,
      updatedAt: new Date().toISOString(),
    }, null, 2))

    if (existsSync(absPath)) {
      await copyFile(absPath, backupPath).catch(() => {})
      if (existsSync(backupPath)) {
        await fsyncFile(backupPath).catch(() => {})
      }
    }

    await writeDurableText(tmpPath, json)
    await rename(tmpPath, absPath)
    await fsyncDirectory(dir)
    await unlink(journalPath).catch(() => {})
  } catch (err) {
    await rm(tmpPath, { force: true }).catch(() => {})
    throw new AtomicWriteError(`Failed to atomically write ${absPath}`, absPath, err)
  }
}

async function readJsonFile<T>(filePath: string): Promise<T> {
  const raw = await readFile(filePath, 'utf-8')
  return JSON.parse(raw) as T
}

export async function atomicReadJson<T>(filePath: string, fallback: () => T): Promise<T> {
  const absPath = resolve(filePath)
  try {
    return await readJsonFile<T>(absPath)
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      const seed = fallback()
      await atomicWriteJson(absPath, seed)
      return seed
    }

    const backupPath = `${absPath}.bak`
    if (existsSync(backupPath)) {
      try {
        return await readJsonFile<T>(backupPath)
      } catch {
        // fall through to a hard failure below
      }
    }

    throw new AtomicWriteError(`Failed to read JSON state from ${absPath}`, absPath, err)
  }
}
