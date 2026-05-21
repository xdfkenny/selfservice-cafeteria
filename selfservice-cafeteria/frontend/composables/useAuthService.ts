const MODE = 'local'

export function useAuthService() {
  const authStore = useAuthStore()

  async function login(userId: string): Promise<boolean> {
    if (MODE === 'local') {
      const user = await authStore.simulateFaceScan()
      return !!user
    }
    const { data } = await useFetch(`/api/auth/login/${userId}`)
    return !!data.value
  }

  async function logout(): Promise<void> {
    if (MODE === 'local') {
      authStore.logout()
      return
    }
    await useFetch('/api/auth/logout', { method: 'POST' })
  }

  async function verifySession(): Promise<boolean> {
    if (MODE === 'local') {
      return authStore.isSessionValid
    }
    const { data } = await useFetch('/api/auth/session')
    return !!data.value
  }

  return { login, logout, verifySession }
}
