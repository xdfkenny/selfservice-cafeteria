export default defineNuxtRouteMiddleware((to) => {
  const authStore = useAuthStore()

  if (!authStore.isAuthenticated) {
    return navigateTo('/')
  }

  if (!authStore.user?.isStaff) {
    return navigateTo('/home')
  }
})
