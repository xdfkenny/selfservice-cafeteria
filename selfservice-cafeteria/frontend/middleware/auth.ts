export default defineNuxtRouteMiddleware((to) => {
  const authStore = useAuthStore()
  
  // Public routes that don't require authentication
  const publicRoutes = ['/', '/language', '/face-scan', '/pin']
  
  if (!authStore.isAuthenticated && !publicRoutes.includes(to.path)) {
    return navigateTo('/')
  }
  
  // If authenticated and trying to access public routes, redirect to home
  if (authStore.isAuthenticated && publicRoutes.includes(to.path)) {
    return navigateTo('/home')
  }
})
