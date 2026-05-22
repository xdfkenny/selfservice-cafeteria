import { defineEventHandler, createError } from 'h3'
import { getMockProducts } from '../../../mocks/products'

export default defineEventHandler(async (event) => {
  const id = event.context.params?.id
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Bad Request' })
  }

  const product = getMockProducts().find(p => p.id === id)
  if (!product) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' })
  }

  return product
})
