import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Session, User } from 'shared/types/index'
import { KIOSK_CONFIG } from 'shared/constants/index'

export const useAuthStore = defineStore('auth', () => {
  const session = ref<Session | null>(null)
  const currentUser = ref<User | null>(null)
  const pinAttempts = ref<number>(0)
  const isLocked = ref<boolean>(false)

  async function login(userId: string, pin: string) {
    const result = await $fetch<{ valid: boolean }>('/api/auth/verify-pin', {
      method: 'POST',
      body: { userId, pin },
    })

    if (!result.valid) {
      throw new Error('Invalid PIN')
    }

    const user = await $fetch<User>('/api/user/profile', {
      query: { userId },
    })
    const now = new Date()
    session.value = {
      token: `local_${userId}_${now.getTime()}`,
      userId,
      createdAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + 15 * 60 * 1000).toISOString(),
    }
    currentUser.value = user
    pinAttempts.value = 0
    isLocked.value = false
    return session.value
  }

  function logout() {
    session.value = null
    currentUser.value = null
    pinAttempts.value = 0
    isLocked.value = false
  }

  function incrementPinAttempts() {
    pinAttempts.value++
    if (pinAttempts.value >= KIOSK_CONFIG.maxPinAttempts) {
      lockAccount()
    }
  }

  function lockAccount() {
    isLocked.value = true
  }

  function resetPinAttempts() {
    pinAttempts.value = 0
    isLocked.value = false
  }

  const isAuthenticated = computed(() => {
    return session.value !== null && currentUser.value !== null
  })

  const sessionExpiry = computed(() => {
    if (!session.value) return null
    return new Date(session.value.expiresAt)
  })

  const isSessionExpiringSoon = computed(() => {
    if (!session.value) return false
    const expiry = new Date(session.value.expiresAt).getTime()
    const now = Date.now()
    const fiveMinutes = 5 * 60 * 1000
    return expiry - now <= fiveMinutes
  })

  return {
    session,
    currentUser,
    pinAttempts,
    isLocked,
    login,
    logout,
    incrementPinAttempts,
    lockAccount,
    resetPinAttempts,
    isAuthenticated,
    sessionExpiry,
    isSessionExpiringSoon,
  }
})
