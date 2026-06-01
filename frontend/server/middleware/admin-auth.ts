// AGENT 4 — admin-auth.ts
import { assertAdminAuthConfigured, requireAdminSession } from '../utils/adminAuth'

const PUBLIC_ADMIN_ENDPOINTS = new Set([
  '/api/admin/auth/login',
  '/api/admin/auth/logout',
])

export default defineEventHandler((event) => {
  const pathname = getRequestURL(event).pathname
  if (!pathname.startsWith('/api/admin/')) {
    return
  }

  const config = useRuntimeConfig(event)

  if (PUBLIC_ADMIN_ENDPOINTS.has(pathname)) {
    if (pathname === '/api/admin/auth/login') {
      assertAdminAuthConfigured(config)
    }
    return
  }

  event.context.adminSession = requireAdminSession(event)
})
