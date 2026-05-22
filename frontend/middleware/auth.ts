import { useAuthStore } from '~/stores/auth.store'
import { defineNuxtRouteMiddleware, navigateTo } from '#imports'

export default defineNuxtRouteMiddleware((to: any, from: any) => {
  const authStore = useAuthStore()
  if (!authStore.isAuthenticated) {
    return navigateTo('/auth')
  }
})
