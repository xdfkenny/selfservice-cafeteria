import { defineEventHandler } from 'h3'
import { getMockProducts } from '../../../mocks/products'

export default defineEventHandler(async (event) => {
  return getMockProducts().filter(p => p.isMealOfTheDay)
})
