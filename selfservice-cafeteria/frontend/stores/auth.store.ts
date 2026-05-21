import { defineStore } from 'pinia'
import type { User, AuthSession } from '~/types'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const session = ref<AuthSession | null>(null)
  const pinAttempts = ref(0)
  const isLocked = ref(false)
  const isFaceScanning = ref(false)
  const faceScanProgress = ref(0)
  const isSimulated = ref(false)

  const isAuthenticated = computed(() => !!user.value && !!session.value)
  const isSessionValid = computed(() => {
    if (!session.value) return false
    return new Date() < new Date(session.value.expiresAt)
  })

  async function simulateFaceScan(): Promise<User | null> {
    isFaceScanning.value = true
    isSimulated.value = true
    faceScanProgress.value = 0

    const { MOCK_USERS } = await import('../../backend-local/mocks/data')
    
    for (let i = 0; i <= 100; i += 10) {
      faceScanProgress.value = i
      await new Promise(resolve => setTimeout(resolve, 200))
    }

    const randomUser = MOCK_USERS[Math.floor(Math.random() * MOCK_USERS.length)]
    user.value = randomUser
    isFaceScanning.value = false
    return randomUser
  }

  async function verifyPin(pin: string): Promise<boolean> {
    if (isLocked.value) return false
    if (!user.value) return false

    if (pin.length < 4 || pin.length > 6) {
      pinAttempts.value++
      if (pinAttempts.value >= 3) {
        isLocked.value = true
      }
      return false
    }

    // Verify PIN against bcrypt hash
    const bcrypt = await import('bcryptjs')
    const isValid = await bcrypt.compare(pin, user.value.pinHash)

    if (!isValid) {
      pinAttempts.value++
      if (pinAttempts.value >= 3) {
        isLocked.value = true
      }
      return false
    }

    pinAttempts.value = 0
    const expiry = new Date()
    expiry.setMinutes(expiry.getMinutes() + 5)
    
    session.value = {
      token: `jwt-${Date.now()}`,
      userId: user.value.id,
      expiresAt: expiry,
      lastActivity: new Date()
    }

    return true
  }

  function logout() {
    user.value = null
    session.value = null
    pinAttempts.value = 0
    isLocked.value = false
    isFaceScanning.value = false
    faceScanProgress.value = 0
  }

  async function updatePin(currentPin: string, newPin: string): Promise<boolean> {
    if (!user.value) return false
    if (newPin.length < 4 || newPin.length > 6) return false

    const bcrypt = await import('bcryptjs')
    const isCurrentValid = await bcrypt.compare(currentPin, user.value.pinHash)
    if (!isCurrentValid) return false

    const newHash = await bcrypt.hash(newPin, 10)
    user.value.pinHash = newHash
    return true
  }

  function updateActivity() {
    if (session.value) {
      session.value.lastActivity = new Date()
    }
  }

  return {
    user,
    session,
    pinAttempts,
    isLocked,
    isFaceScanning,
    faceScanProgress,
    isSimulated,
    isAuthenticated,
    isSessionValid,
    simulateFaceScan,
    verifyPin,
    updatePin,
    logout,
    updateActivity
  }
})
