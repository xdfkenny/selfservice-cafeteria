import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User, Transaction } from 'shared/types/index'

export const useUserStore = defineStore('user', () => {
  const profile = ref<User | null>(null)
  const balance = ref<number>(0)
  const transactions = ref<Transaction[]>([])
  const favorites = ref<string[]>([])

  async function fetchProfile(userId: string) {
    profile.value = await $fetch<User>('/api/user/profile', {
      query: { userId },
    })
    favorites.value = favorites.value
  }

  async function fetchBalance(userId: string) {
    const result = await $fetch<{ balance: number }>('/api/user/balance', {
      query: { userId },
    })
    balance.value = result.balance
  }

  async function fetchHistory(userId: string, limit?: number) {
    transactions.value = await $fetch<Transaction[]>('/api/user/history', {
      query: { userId, limit },
    }).catch(() => [])
  }

  function debitBalance(amount: number) {
    const nextBalance = Math.max(0, Math.round((balance.value - amount) * 100) / 100)
    balance.value = nextBalance
    if (profile.value) {
      profile.value.balance = nextBalance
    }
  }

  function updateFavorites(productId: string) {
    const index = favorites.value.indexOf(productId)
    if (index === -1) {
      favorites.value.push(productId)
    } else {
      favorites.value.splice(index, 1)
    }
  }

  function addFavorite(productId: string) {
    if (!favorites.value.includes(productId)) {
      favorites.value.push(productId)
    }
  }

  function removeFavorite(productId: string) {
    const index = favorites.value.indexOf(productId)
    if (index !== -1) {
      favorites.value.splice(index, 1)
    }
  }

  async function updatePin(currentPin: string, newPin: string) {
    if (!profile.value) {
      throw new Error('No active profile')
    }
    const result = await $fetch<{ valid: boolean }>('/api/auth/verify-pin', {
      method: 'POST',
      body: { userId: profile.value.id, pin: currentPin },
    })
    if (!result.valid) {
      throw new Error('Current PIN is incorrect')
    }
    return newPin.length >= 4
  }

  const balanceStatus = computed<'healthy' | 'warning' | 'critical'>(() => {
    if (balance.value > 20) return 'healthy'
    if (balance.value > 5) return 'warning'
    return 'critical'
  })

  const hasAllergies = computed(() => {
    if (!profile.value) return false
    return profile.value.allergies.length > 0
  })

  const dietaryFilters = computed(() => {
    if (!profile.value) return []
    return profile.value.dietaryRestrictions
  })

  return {
    profile,
    balance,
    transactions,
    favorites,
    fetchProfile,
    fetchBalance,
    fetchHistory,
    debitBalance,
    updateFavorites,
    addFavorite,
    removeFavorite,
    updatePin,
    balanceStatus,
    hasAllergies,
    dietaryFilters,
  }
})
