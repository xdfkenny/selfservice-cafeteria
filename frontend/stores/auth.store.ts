import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Session, User } from 'shared/types/index'
import { KIOSK_CONFIG } from 'shared/constants/index'

interface PinVerificationResult {
  valid: boolean
  locked: boolean
  attempts: number
  remainingAttempts: number
  maxAttempts: number
  lockedUntil?: number
}

export const useAuthStore = defineStore('auth', () => {
  const session = ref<Session | null>(null)
  const currentUser = ref<User | null>(null)
  const pinAttempts = ref<number>(0)
  const isLocked = ref<boolean>(false)

  function applyPinVerificationState(result: PinVerificationResult) {
    pinAttempts.value = Math.min(result.attempts, result.maxAttempts)
    isLocked.value = result.locked
  }

  async function login(userId: string, pin: string) {
    try {
      const result = await $fetch<PinVerificationResult>('/api/auth/verify-pin', {
        method: 'POST',
        body: { userId, pin },
      })

      if (!result.valid) {
        applyPinVerificationState(result)
        throw new Error(result.locked ? 'PIN_LOCKED' : 'INVALID_PIN')
      }

      pinAttempts.value = 0
      isLocked.value = false
    } catch (error: any) {
      const result = error?.data as Partial<PinVerificationResult> | undefined
      if (result && typeof result.valid === 'boolean') {
        applyPinVerificationState({
          valid: Boolean(result.valid),
          locked: Boolean(result.locked),
          attempts: Number(result.attempts || 0),
          remainingAttempts: Number(result.remainingAttempts || 0),
          maxAttempts: Number(result.maxAttempts || KIOSK_CONFIG.maxPinAttempts),
          lockedUntil: typeof result.lockedUntil === 'number' ? result.lockedUntil : undefined,
        })
      }

      throw error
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

  function extendSession(minutes: number = 15) {
    if (!session.value) return

    const now = new Date()
    session.value = {
      ...session.value,
      expiresAt: new Date(now.getTime() + minutes * 60 * 1000).toISOString(),
    }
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
    extendSession,
    isAuthenticated,
    sessionExpiry,
    isSessionExpiringSoon,
  }
})
