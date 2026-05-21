const MODE = 'local'

export function useUserService() {
  const userStore = useUserStore()

  async function getProfile(userId: string) {
    if (MODE === 'local') {
      await userStore.loadUserData(userId)
      return userStore.currentUser
    }
    const { data } = await useFetch(`/api/users/${userId}`)
    return data.value
  }

  async function getBalance(userId: string) {
    if (MODE === 'local') {
      return userStore.balance
    }
    const { data } = await useFetch(`/api/users/${userId}/balance`)
    return data.value
  }

  async function getHistory(userId: string) {
    if (MODE === 'local') {
      return userStore.recentTransactions
    }
    const { data } = await useFetch(`/api/users/${userId}/transactions`)
    return data.value
  }

  return { getProfile, getBalance, getHistory }
}
