import { getAndinoProducts } from '../../utils/andino'

export default defineEventHandler(async (event) => {
  return getAndinoProducts(event)
})
