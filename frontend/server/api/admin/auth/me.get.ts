import { getAdminSession } from '../../../utils/adminSession'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const session = getAdminSession(event, String(config.adminSessionSecret || ''))

  if (!session) {
    throw createError({ statusCode: 401, statusMessage: 'Not authenticated' })
  }

  return {
    ok: true,
    username: session.username,
    role: session.role,
    iat: session.iat,
    exp: session.exp,
  }
})
