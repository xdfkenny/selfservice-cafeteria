import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { User } from 'shared/types'
import { hashPin } from './pin'

// Serialize read-modify-write cycles to prevent concurrent write interleaving
let _lock: Promise<void> = Promise.resolve()
export function serialized<T>(fn: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    _lock = _lock.then(() => fn().then(resolve, reject), () => fn().then(resolve, reject))
  })
}

export interface FaceRecord {
  id: string
  userId: string
  name: string
  grade: string
  photo: string
  imagePreview?: string
  descriptor: number[]
  engine: string
  pinHash: string
  balance: number
  isSubsidized: boolean
  dietaryRestrictions: User['dietaryRestrictions']
  allergies: User['allergies']
  createdAt: string
  updatedAt: string
}

const dbPath = join(process.cwd(), 'server', 'data', 'faces.json')

async function ensureDb() {
  await mkdir(dirname(dbPath), { recursive: true })
  try {
    await readFile(dbPath, 'utf8')
  } catch {
    await writeFile(dbPath, '[]', 'utf8')
  }
}

async function readPersistedFaceRecords(): Promise<FaceRecord[]> {
  await ensureDb()
  const raw = await readFile(dbPath, 'utf8')
  try {
    const records = JSON.parse(raw) as FaceRecord[]
    return Array.isArray(records) ? records : []
  } catch {
    return []
  }
}

export async function readFaceRecords(): Promise<FaceRecord[]> {
  return readPersistedFaceRecords()
}

export async function writeFaceRecords(records: FaceRecord[]) {
  await ensureDb()
  await writeFile(dbPath, `${JSON.stringify(records, null, 2)}\n`, 'utf8')
}

export async function upsertFaceRecord(input: {
  userId: string
  name: string
  grade: string
  photo?: string
  imagePreview?: string
  descriptor: number[]
  engine: string
  pin?: string
  balance?: number
}) {
  return serialized(async () => {
    const records = await readPersistedFaceRecords()
    const now = new Date().toISOString()
    const existingIndex = records.findIndex(record => record.userId === input.userId)
    const existing = existingIndex >= 0 ? records[existingIndex] : null
    const record: FaceRecord = {
      id: existing?.id ?? `face_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      userId: input.userId,
      name: input.name,
      grade: input.grade,
      photo: input.photo || existing?.photo || '/images/avatar-placeholder.svg',
      imagePreview: input.imagePreview || existing?.imagePreview,
      descriptor: input.descriptor,
      engine: input.engine,
      pinHash: input.pin ? hashPin(input.pin) : existing?.pinHash ?? hashPin('123456'),
      balance: input.balance ?? existing?.balance ?? 2500,
      isSubsidized: existing?.isSubsidized ?? false,
      dietaryRestrictions: existing?.dietaryRestrictions ?? [],
      allergies: existing?.allergies ?? [],
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    }

    if (existingIndex >= 0) {
      records[existingIndex] = record
    } else {
      records.unshift(record)
    }
    await writeFaceRecords(records)
    return record
  })
}

export function faceRecordToUser(record: FaceRecord): User {
  return {
    id: record.userId,
    name: record.name,
    grade: record.grade,
    photo: record.photo,
    faceDescriptor: record.descriptor,
    pinHash: record.pinHash,
    balance: record.balance,
    isSubsidized: record.isSubsidized,
    dietaryRestrictions: record.dietaryRestrictions,
    allergies: record.allergies,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  }
}
