// AGENT 4 — adminData.ts
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { AdminProduct, AdminSettings, AdminUser } from './mockAdminData'
import { defaultAdminSettings, mockAdminUsers, mockProducts } from './mockAdminData'
import { readFaceRecords } from './faceDb'
import { resolveKioskPath } from './runtimePaths'

const productsPath = resolveKioskPath('data', 'admin', 'products.json')
const usersPath = resolveKioskPath('data', 'admin', 'users.json')
const settingsPath = resolveKioskPath('data', 'admin', 'settings.json')

let writeLock: Promise<void> = Promise.resolve()

function cloneProducts(): AdminProduct[] {
  return mockProducts.map((product) => ({ ...product }))
}

function cloneUsers(): AdminUser[] {
  return mockAdminUsers.map((user) => ({ ...user }))
}

function cloneSettings(): AdminSettings {
  return { ...defaultAdminSettings }
}

function withWriteLock<T>(fn: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    writeLock = writeLock.then(() => fn().then(resolve, reject), () => fn().then(resolve, reject))
  })
}

async function ensureJsonFile<T>(filePath: string, seedFactory: () => T): Promise<void> {
  await mkdir(dirname(filePath), { recursive: true })

  try {
    await readFile(filePath, 'utf8')
  } catch {
    await writeFile(filePath, `${JSON.stringify(seedFactory(), null, 2)}\n`, 'utf8')
  }
}

async function readJsonFile<T>(filePath: string, seedFactory: () => T): Promise<T> {
  await ensureJsonFile(filePath, seedFactory)
  const raw = await readFile(filePath, 'utf8')

  try {
    return JSON.parse(raw) as T
  } catch {
    const fallback = seedFactory()
    await writeJsonFile(filePath, fallback)
    return fallback
  }
}

async function writeJsonFile<T>(filePath: string, value: T): Promise<void> {
  await mkdir(dirname(filePath), { recursive: true })
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8')
}

export async function readAdminSettings(): Promise<AdminSettings> {
  return readJsonFile(settingsPath, cloneSettings)
}

export async function updateAdminSettings(input: Partial<AdminSettings>): Promise<AdminSettings> {
  return withWriteLock(async () => {
    const current = await readAdminSettings()
    const next: AdminSettings = {
      kioskName: input.kioskName ?? current.kioskName,
      language: input.language ?? current.language,
      timezone: input.timezone ?? current.timezone,
    }

    await writeJsonFile(settingsPath, next)
    return next
  })
}

export async function readAdminProducts(): Promise<AdminProduct[]> {
  return readJsonFile(productsPath, cloneProducts)
}

export async function createAdminProduct(input: Omit<AdminProduct, 'id' | 'image' | 'createdAt' | 'updatedAt'> & { image?: string }): Promise<AdminProduct> {
  return withWriteLock(async () => {
    const products = await readAdminProducts()
    const now = new Date().toISOString()
    const product: AdminProduct = {
      id: `product_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      name: input.name,
      price: input.price,
      category: input.category,
      stock: input.stock,
      active: input.active,
      image: input.image || '/images/placeholder-product.svg',
      createdAt: now,
      updatedAt: now,
    }

    products.unshift(product)
    await writeJsonFile(productsPath, products)
    return product
  })
}

export async function updateAdminProduct(id: string, input: Partial<AdminProduct>): Promise<AdminProduct> {
  return withWriteLock(async () => {
    const products = await readAdminProducts()
    const index = products.findIndex((product) => product.id === id)
    if (index < 0) {
      throw createError({ statusCode: 404, statusMessage: 'Product not found' })
    }

    const next: AdminProduct = {
      ...products[index],
      ...input,
      id,
      updatedAt: new Date().toISOString(),
    }

    products[index] = next
    await writeJsonFile(productsPath, products)
    return next
  })
}

export async function readAdminUsers(): Promise<AdminUser[]> {
  const storedUsers = await readJsonFile(usersPath, cloneUsers)
  const usersById = new Map<string, AdminUser>(storedUsers.map((user) => [user.id, { ...user }]))
  const faceRecords = await readFaceRecords()

  for (const record of faceRecords) {
    const existing = usersById.get(record.userId)
    usersById.set(record.userId, {
      id: record.userId,
      name: record.name,
      grade: record.grade,
      balance: record.balance,
      active: existing?.active ?? true,
      faceStatus: record.engine === 'arcface_buffalo_l' ? 'arcface' : 'legacy',
      createdAt: existing?.createdAt ?? record.createdAt,
    })
  }

  return Array.from(usersById.values()).sort((left, right) => right.createdAt.localeCompare(left.createdAt))
}

export async function updateAdminUser(id: string, input: Partial<AdminUser>): Promise<AdminUser> {
  return withWriteLock(async () => {
    const users = await readAdminUsers()
    const index = users.findIndex((user) => user.id === id)
    if (index < 0) {
      throw createError({ statusCode: 404, statusMessage: 'User not found' })
    }

    const next: AdminUser = {
      ...users[index],
      ...input,
      id,
    }

    users[index] = next
    await writeJsonFile(usersPath, users)
    return next
  })
}
