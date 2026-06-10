import { getAndinoProductsWithMetadata } from '../../utils/andino'
import { mockProducts } from '../../../composables/services/useProductService'

export default defineEventHandler(async (event) => {
  try {
    const result = await getAndinoProductsWithMetadata(event)
    setHeader(event, 'X-Product-Catalog-Source', result.cacheSource)
    setHeader(event, 'X-Product-Catalog-Version', result.versionHash)
    setHeader(event, 'X-Product-Catalog-Fetched-At', String(result.fetchedAt))
    setHeader(event, 'X-Product-Catalog-Ttl', String(result.ttl))
    return result.products
  } catch (error) {
    const config = useRuntimeConfig(event) as Record<string, unknown>
    const isApiMode = String((config.public as Record<string, unknown>)?.productServiceMode ?? '') === 'api'

    if (isApiMode) {
      throw createError({
        statusCode: 503,
        statusMessage: 'Product service unavailable',
      })
    }

    console.warn('[products] Andino unavailable, falling back to mock data:', error)
    setHeader(event, 'X-Product-Catalog-Source', 'local-fallback')
    setHeader(event, 'X-Product-Catalog-Fetched-At', String(Date.now()))
    return mockProducts
  }
})
