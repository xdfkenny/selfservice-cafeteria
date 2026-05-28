import { defineNuxtRouteMiddleware, navigateTo } from '#imports'

const PUBLIC_ADMIN_ROUTES = ['/admin/login']

let sessionCache: { ok: boolean; expiresAt: number } | null = null

export default defineNuxtRouteMiddleware(async (to: any) => {
  // Skip auth check for public admin pages
  if (PUBLIC_ADMIN_ROUTES.includes(to.path)) return

  // Fast-path: cached session (5s TTL) avoids an HTTP round-trip on every
  // client-side navigation while still being reactive to session expiry.
  if (sessionCache && Date.now() < sessionCache.expiresAt) {
    if (!sessionCache.ok) {
      return navigateTo({
        path: '/admin/login',
        query: { redirect: to.fullPath },
      })
    }
    return
  }

  // Lightweight API check — verifies the httpOnly cookie server-side.
  try {
    await $fetch('/api/admin/auth/me', { method: 'GET' })
    sessionCache = { ok: true, expiresAt: Date.now() + 5000 }
  } catch {
    sessionCache = { ok: false, expiresAt: Date.now() + 5000 }
    return navigateTo({
      path: '/admin/login',
      query: { redirect: to.fullPath },
    })
  }
})
