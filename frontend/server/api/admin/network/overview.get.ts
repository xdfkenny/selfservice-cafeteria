import { getAdminSession } from '../../../utils/adminSession'
import { getAdminNetworkOverview } from '../../../utils/adminNetworkAdapter'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const session = getAdminSession(event, String(config.adminSessionSecret || ''))

  if (!session) {
    throw createError({ statusCode: 401, statusMessage: 'Not authenticated' })
  }

  return getAdminNetworkOverview()
})
