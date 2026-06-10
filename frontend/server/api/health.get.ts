import { getHealthSnapshot } from '../utils/health'

export default defineEventHandler(async () => {
  return getHealthSnapshot()
})
