import { defineNuxtRouteMiddleware, navigateTo, useRequestHeaders, useState } from '#imports'

const PUBLIC_ADMIN_ROUTES = ['/admin/login']
const SESSION_CACHE_TTL_MS = 5000

export default defineNuxtRouteMiddleware(async (to: any) => {
  const sessionCache = useState<{ ok: boolean; expiresAt: number } | null>('admin-session-cache', () => null)

  if (PUBLIC_ADMIN_ROUTES.includes(to.path)) return

  // Keep a short-lived client cache so normal admin navigation does not hammer
  // the auth endpoint, but avoid sharing auth state through module scope.
  if (import.meta.client && sessionCache.value?.ok && Date.now() < sessionCache.value.expiresAt) {
    return
  }

  try {
    await $fetch('/api/admin/auth/me', {
      method: 'GET',
      headers: import.meta.server ? useRequestHeaders(['cookie']) : undefined,
    })

    sessionCache.value = {
      ok: true,
      expiresAt: Date.now() + SESSION_CACHE_TTL_MS,
    }
  } catch (error: any) {
    sessionCache.value = null

    const statusCode = Number(
      error?.statusCode
      ?? error?.response?.status
      ?? error?.data?.statusCode
      ?? 0,
    )

    // During dev-server rebuilds and transient HMR turbulence, do not eject
    // the user unless the server explicitly confirms the session is gone.
    if (statusCode !== 401) {
      return
    }

    return navigateTo({
      path: '/admin/login',
      query: { redirect: to.fullPath },
    })
  }
})
