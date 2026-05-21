import { defineStore } from 'pinia'
import type { User, Transaction } from '../../shared/types'
import { useOrderStore } from './order.store'

export const useUserStore = defineStore('user', () => {
  const currentUser = ref<User | null>(null)
  const transactions = ref<Transaction[]>([])
  const favorites = ref<string[]>([])
  const isLoading = ref(false)

  const balance = computed(() => currentUser.value?.balance ?? 0)
  const isLowBalance = computed(() => balance.value < 500)
  const recentTransactions = computed(() =>
    transactions.value
      .filter(t => t.userId === currentUser.value?.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 20)
  )

  const isFavorite = computed(() => (productId: string) => favorites.value.includes(productId))

  const frequentItems = computed(() => {
    const orderStore = useOrderStore()
    if (!currentUser.value) return []

    const userOrders = orderStore.userOrders(currentUser.value.id)
    const productCounts = new Map<string, number>()

    userOrders.forEach(order => {
      order.items.forEach(item => {
        const count = productCounts.get(item.product.id) || 0
        productCounts.set(item.product.id, count + item.quantity)
      })
    })

    return Array.from(productCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([productId]) => productId)
  })

  async function loadUserData(userId: string) {
    isLoading.value = true
    const { MOCK_USERS, MOCK_TRANSACTIONS } = await import('../../backend-local/mocks/data')
    const orderStore = useOrderStore()

    currentUser.value = MOCK_USERS.find(u => u.id === userId) ?? null
    transactions.value = MOCK_TRANSACTIONS.filter(t => t.userId === userId)
    await orderStore.loadOrders(userId)
    isLoading.value = false
  }

  function deductBalance(amount: number) {
    if (currentUser.value) {
      currentUser.value.balance -= amount
    }
  }

  function addFavorite(productId: string) {
    if (!favorites.value.includes(productId)) {
      favorites.value.push(productId)
    }
  }

  function removeFavorite(productId: string) {
    const index = favorites.value.indexOf(productId)
    if (index > -1) {
      favorites.value.splice(index, 1)
    }
  }

  return {
    currentUser,
    transactions,
    favorites,
    isLoading,
    balance,
    isLowBalance,
    recentTransactions,
    isFavorite,
    frequentItems,
    loadUserData,
    deductBalance,
    addFavorite,
    removeFavorite
  }
})
