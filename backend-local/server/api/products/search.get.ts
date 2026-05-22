import { defineEventHandler, createError } from 'h3'
import { getMockProducts } from '../../../mocks/products'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const { q } = query as { q?: string }

  if (!q) {
    throw createError({ statusCode: 400, statusMessage: 'Bad Request' })
  }

  const search = q.toLowerCase()
  return getMockProducts().filter(p =>
    Object.values(p.name).some(v => v.toLowerCase().includes(search)) ||
    Object.values(p.description).some(v => v.toLowerCase().includes(search))
  )
})
