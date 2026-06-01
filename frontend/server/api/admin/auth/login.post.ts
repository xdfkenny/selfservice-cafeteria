import { assertAdminAuthConfigured } from '../../../utils/adminAuth'
import { assertAdminLoginAllowed, clearAdminLoginThrottle, recordFailedAdminLogin } from '../../../utils/adminSecurityThrottle'
import { createAdminSession } from '../../../utils/adminSession'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const { username, pin } = await readBody(event) || {}

  if (!username || !pin) {
    throw createError({ statusCode: 400, statusMessage: 'Username and PIN are required' })
  }

  assertAdminLoginAllowed(event)

  const { username: expectedUser, pin: expectedPin } = assertAdminAuthConfigured(config)
  if (username !== expectedUser || pin !== expectedPin) {
    recordFailedAdminLogin(event)
    throw createError({ statusCode: 401, statusMessage: 'Invalid credentials' })
  }

  clearAdminLoginThrottle(event)
  createAdminSession(event, username, String(config.adminSessionSecret || ''))

  return { ok: true, role: 'admin', username }
})
