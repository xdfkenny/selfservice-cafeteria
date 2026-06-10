import type { H3Event } from 'h3'
import type { Category, Product, User } from 'shared/types'
import { getOrFetchWithSource, type P2PCacheFetchSource } from './p2pCache'
import { getP2PCacheReadyHandler, getP2PSocketManager } from './p2pRuntime'

interface AndinoCategory {
  id?: number
  name?: string | null
}

interface AndinoInventory {
  status?: number
  stock?: number
  price?: string | number
}

interface AndinoProduct {
  id: number
  name?: string | null
  description?: string | null
  status?: number
  image?: string | null
  price?: string | number | null
  stock?: number | null
  created_at?: string
  updated_at?: string
  category?: AndinoCategory | null
  inventories?: AndinoInventory[] | null
}

interface AndinoWallet {
  balance?: string | number | null
}

interface AndinoUserResponse {
  id: number
  name?: string | null
  last_name?: string | null
  avatar?: string | null
  typeUser?: string | null
  created_at?: string
  updated_at?: string
  wallet?: AndinoWallet | null
}

interface AndinoPaginatedProducts {
  data: AndinoProduct[]
  current_page: number
  last_page: number
}

export interface AndinoProductsResult {
  products: Product[]
  cacheSource: P2PCacheFetchSource
  versionHash: string
  fetchedAt: number
  ttl: number
}

const PLACEHOLDER_PRODUCT_IMAGE = '/images/placeholder-product.svg'
const PLACEHOLDER_AVATAR = '/images/avatar-placeholder.svg'

function parseNumber(input: unknown, fallback = 0): number {
  if (typeof input === 'number' && Number.isFinite(input)) return input
  if (typeof input === 'string') {
    const parsed = Number.parseFloat(input)
    if (Number.isFinite(parsed)) return parsed
  }
  return fallback
}

function toCategory(andinoCategoryName?: string | null): Category {
  const normalized = (andinoCategoryName || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

  if (normalized.includes('bebida')) return 'beverages'
  if (normalized.includes('postre')) return 'desserts'
  if (normalized.includes('chucheria') || normalized.includes('snack')) return 'snacks'
  if (normalized.includes('almuerzo') || normalized.includes('desayuno') || normalized.includes('comida')) return 'hot-meals'
  if (normalized.includes('racion') || normalized.includes('ensalada') || normalized.includes('sandwich')) return 'cold-meals'
  return 'snacks'
}

function buildLabels(source: string): Record<string, string> {
  const label = source.trim()
  return {
    en: label,
    es: label,
    zh: label,
    fr: label,
  }
}

function mapAndinoProduct(product: AndinoProduct): Product | null {
  const name = (product.name || '').trim()
  if (!name) return null

  const inventory = Array.isArray(product.inventories) ? product.inventories[0] : undefined
  const inventoryStatus = typeof inventory?.status === 'number' ? inventory.status : 1
  const productStatus = typeof product.status === 'number' ? product.status : 1
  const isActive = productStatus === 1 && inventoryStatus === 1
  if (!isActive) return null

  const price = parseNumber(inventory?.price ?? product.price, 0)
  const stock = Math.max(0, Math.floor(parseNumber(inventory?.stock ?? product.stock, 0)))
  const description = (product.description || '').trim() || name
  const now = new Date().toISOString()

  return {
    id: String(product.id),
    name: buildLabels(name),
    description: buildLabels(description),
    price,
    category: toCategory(product.category?.name),
    sourceCategoryName: (product.category?.name || '').trim() || undefined,
    image: (product.image || '').trim() || PLACEHOLDER_PRODUCT_IMAGE,
    stock,
    portionSizes: [
      {
        key: 'regular',
        label: { en: 'Regular', es: 'Regular', zh: 'Regular', fr: 'Regular' },
        priceModifier: 0,
      },
    ],
    allergens: [],
    dietary: [],
    nutrition: { calories: 0, protein: 0, carbs: 0, fat: 0, sodium: 0, sugar: 0 },
    isMealOfTheDay: false,
    isCombo: false,
    preparationTimeMinutes: 5,
    createdAt: product.created_at || now,
    updatedAt: product.updated_at || product.created_at || now,
  }
}

export function getAndinoPrototypeUserId(event: H3Event): string {
  const config = useRuntimeConfig(event)
  return String(config.andinoPrototypeUserId || '').trim()
}

export function isAndinoPrototypeUser(event: H3Event, userId?: string): boolean {
  if (!userId) return false
  const prototypeId = getAndinoPrototypeUserId(event)
  return Boolean(prototypeId) && String(userId).trim() === prototypeId
}

export async function andinoFetch<T>(event: H3Event, path: string): Promise<T> {
  const config = useRuntimeConfig(event)
  const baseURL = String(config.andinoBaseUrl || '').trim().replace(/\/+$/, '')
  const token = String(config.andinoAccessToken || '').trim()

  if (!baseURL || !token) {
    throw createError({ statusCode: 503, statusMessage: 'Andino service not configured' })
  }

  try {
    return await $fetch<T>(path, {
      baseURL,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    })
  } catch (error) {
    throw createError({
      statusCode: 502,
      statusMessage: `Andino request failed for ${path}`,
      data: error,
    })
  }
}

async function fetchAllAndinoProducts(event: H3Event): Promise<Product[]> {
  const firstPage = await andinoFetch<AndinoPaginatedProducts>(event, '/api/pos/products?page=1')
  const rawProducts: AndinoProduct[] = [...firstPage.data]
  const totalPages = firstPage.last_page
  const CONCURRENCY = 5

  for (let batchStart = 2; batchStart <= totalPages; batchStart += CONCURRENCY) {
    const batch: Promise<AndinoPaginatedProducts>[] = []
    for (let page = batchStart; page < batchStart + CONCURRENCY && page <= totalPages; page++) {
      batch.push(andinoFetch<AndinoPaginatedProducts>(event, `/api/pos/products?page=${page}`))
    }
    const responses = await Promise.all(batch)
    for (const response of responses) {
      rawProducts.push(...response.data)
    }
  }

  const mapped = rawProducts
    .map(mapAndinoProduct)
    .filter((product): product is Product => Boolean(product))

  const seen = new Set<string>()
  return mapped.filter((product) => {
    if (seen.has(product.id)) return false
    seen.add(product.id)
    return true
  })
}

export async function getAndinoProductsWithMetadata(event: H3Event): Promise<AndinoProductsResult> {
  const config = useRuntimeConfig(event)
  const sharedSecret = String(config.p2pSecret || '')

  const result = await getOrFetchWithSource<Product[]>(
    'products',
    async () => {
      return fetchAllAndinoProducts(event)
    },
    60,
    {
      broadcastCacheNeed: (resource, requestId) => {
        const manager = getP2PSocketManager()
        if (manager?.broadcast) {
          manager.broadcast({
            type: 'cache:need',
            resource,
            requestId,
            nodeId: '',
            timestamp: Date.now(),
          })
        }
      },
      broadcastCacheReady: (resource, requestId, versionHash) => {
        const manager = getP2PSocketManager()
        if (manager?.broadcast) {
          manager.broadcast({
            type: 'cache:ready',
            resource,
            requestId,
            versionHash,
            timestamp: Date.now(),
          })
        }
      },
      waitForCacheReady: async (requestId, timeoutMs) => {
        const globalHandler = getP2PCacheReadyHandler()
        if (typeof globalHandler?.registerWaiter === 'function') {
          return globalHandler.registerWaiter(requestId, timeoutMs)
        }
        return null
      },
      requestFromPeer: async (resource, nodeId) => {
        const { usePeerState } = await import('./p2pPeerState')
        const { requestFromPeer: doRequest } = await import('./p2pClient')
        const peerState = usePeerState()
        const peer = peerState.get(nodeId)
        if (!peer) {
          peerState.recordFailure(nodeId)
          return null
        }

        const entry = await doRequest<Product[]>(resource, peer, sharedSecret)
        if (entry) {
          peerState.recordSuccess(nodeId)
        } else {
          peerState.recordFailure(nodeId)
        }
        return entry
      },
    }
  )

  return {
    products: result.entry.data,
    cacheSource: result.source,
    versionHash: result.entry.versionHash,
    fetchedAt: result.entry.fetchedAt,
    ttl: result.entry.ttl,
  }
}

export async function getAndinoProducts(event: H3Event): Promise<Product[]> {
  const result = await getAndinoProductsWithMetadata(event)
  return result.products
}

export async function getAndinoPrototypeUser(event: H3Event): Promise<User> {
  const andinoUser = await andinoFetch<AndinoUserResponse>(event, '/api/auth/user')
  const fullName = `${andinoUser.name || ''} ${andinoUser.last_name || ''}`.trim() || 'Andino User'
  const role = andinoUser.typeUser ? String(andinoUser.typeUser) : 'representative'
  const now = new Date().toISOString()

  return {
    id: String(andinoUser.id),
    name: fullName,
    grade: role.charAt(0).toUpperCase() + role.slice(1),
    photo: (andinoUser.avatar || '').trim() || PLACEHOLDER_AVATAR,
    faceDescriptor: [],
    pinHash: '',
    balance: parseNumber(andinoUser.wallet?.balance, 0),
    isSubsidized: false,
    dietaryRestrictions: [],
    allergies: [],
    createdAt: andinoUser.created_at || now,
    updatedAt: andinoUser.updated_at || andinoUser.created_at || now,
  }
}

export function getAndinoPrototypePin(event: H3Event): string {
  const config = useRuntimeConfig(event)
  return String(config.andinoPrototypePin || '').trim()
}
