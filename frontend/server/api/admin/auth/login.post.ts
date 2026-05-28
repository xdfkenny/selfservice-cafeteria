import { createAdminSession } from '../../../utils/adminSession'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const { username, pin } = await readBody(event) || {}

  if (!username || !pin) {
    throw createError({ statusCode: 400, statusMessage: 'Username and PIN are required' })
  }

  const [expectedUser, expectedPin] = String(config.adminCredentials).split(':')
  if (username !== expectedUser || pin !== expectedPin) {
    throw createError({ statusCode: 401, statusMessage: 'Invalid credentials' })
  }

  createAdminSession(event, username, String(config.adminSessionSecret || ''))

  return { ok: true, role: 'admin', username }
})
