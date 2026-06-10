import type { User } from 'shared/types'
import { hashPin } from './pin'
import { resolveKioskPath } from './runtimePaths'
import { atomicWriteJson, atomicReadJson } from './atomicWrite'
import { generateIdempotencyKey, isBalanceDeltaCompleted, markBalanceDeltaCompleted } from './idempotency'

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100
}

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

const dbPath = resolveKioskPath('server', 'data', 'faces.json')

async function readPersistedFaceRecords(): Promise<FaceRecord[]> {
  return atomicReadJson(dbPath, () => [] as FaceRecord[])
}

export async function readFaceRecords(): Promise<FaceRecord[]> {
  return readPersistedFaceRecords()
}

export async function writeFaceRecords(records: FaceRecord[]) {
  await atomicWriteJson(dbPath, records)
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
    const pinHash = input.pin
      ? hashPin(input.pin)
      : existing?.pinHash

    if (!pinHash) {
      throw createError({ statusCode: 400, statusMessage: 'PIN is required for new face records' })
    }

    const record: FaceRecord = {
      id: existing?.id ?? `face_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      userId: input.userId,
      name: input.name,
      grade: input.grade,
      photo: input.photo || existing?.photo || '/images/avatar-placeholder.svg',
      imagePreview: input.imagePreview || existing?.imagePreview,
      descriptor: input.descriptor,
      engine: input.engine,
      pinHash,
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

export async function updateFaceRecordPin(userId: string, pin: string): Promise<void> {
  await serialized(async () => {
    const records = await readPersistedFaceRecords()
    const index = records.findIndex((record) => record.userId === userId)
    if (index < 0) {
      throw createError({ statusCode: 404, statusMessage: 'User not found' })
    }

    records[index] = {
      ...records[index],
      pinHash: hashPin(pin),
      updatedAt: new Date().toISOString(),
    }

    await writeFaceRecords(records)
  })
}

export async function applyFaceRecordBalanceDelta(userId: string, delta: number, idempotencyKey?: string): Promise<FaceRecord> {
  if (!Number.isFinite(delta)) {
    throw createError({ statusCode: 400, statusMessage: 'Balance delta must be a finite number' })
  }

  const key = idempotencyKey || generateIdempotencyKey('balance', userId, delta.toFixed(2))
  if (isBalanceDeltaCompleted(key)) {
    const records = await readPersistedFaceRecords()
    const existing = records.find((record) => record.userId === userId)
    if (existing) return existing
    throw createError({ statusCode: 404, statusMessage: 'User not found' })
  }

  return serialized(async () => {
    if (isBalanceDeltaCompleted(key)) {
      const existing = (await readPersistedFaceRecords()).find((record) => record.userId === userId)
      if (existing) return existing
      throw createError({ statusCode: 404, statusMessage: 'User not found' })
    }

    const records = await readPersistedFaceRecords()
    const index = records.findIndex((record) => record.userId === userId)
    if (index < 0) {
      throw createError({ statusCode: 404, statusMessage: 'User not found' })
    }

    const current = records[index]
    const nextBalance = roundCurrency(current.balance + delta)
    if (nextBalance < 0) {
      throw createError({ statusCode: 409, statusMessage: 'Insufficient balance' })
    }

    records[index] = {
      ...current,
      balance: nextBalance,
      updatedAt: new Date().toISOString(),
    }

    await writeFaceRecords(records)
    markBalanceDeltaCompleted(key)
    return records[index]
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
