const MODE = 'local'

export function useOrderService() {
  const orderStore = useOrderStore()

  async function createOrder(orderData: any) {
    if (MODE === 'local') {
      return await orderStore.createOrder(orderData)
    }
    const { data } = await useFetch('/api/orders', {
      method: 'POST',
      body: orderData
    })
    return data.value
  }

  async function getReceipts(userId: string) {
    if (MODE === 'local') {
      await orderStore.loadOrders(userId)
      return orderStore.userOrders(userId)
    }
    const { data } = await useFetch(`/api/orders/user/${userId}`)
    return data.value
  }

  async function rateOrder(orderId: string, rating: number, feedback?: string) {
    if (MODE === 'local') {
      orderStore.rateOrder(orderId, rating, feedback)
      return true
    }
    const { data } = await useFetch(`/api/orders/${orderId}/rate`, {
      method: 'POST',
      body: { rating, feedback }
    })
    return data.value
  }

  return { createOrder, getReceipts, rateOrder }
}
