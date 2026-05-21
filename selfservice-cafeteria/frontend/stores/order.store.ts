import { defineStore } from 'pinia'
import type { Order } from '../../shared/types'

export const useOrderStore = defineStore('order', () => {
  const orders = ref<Order[]>([])
  const currentOrder = ref<Order | null>(null)
  const isLoading = ref(false)
  const nextOrderNumber = ref(1001)

  const userOrders = computed(() => (userId: string) =>
    orders.value
      .filter(o => o.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  )

  async function createOrder(orderData: Partial<Order>): Promise<Order> {
    const order: Order = {
      id: `order-${Date.now()}`,
      userId: orderData.userId || '',
      items: orderData.items || [],
      total: orderData.total || 0,
      status: 'pending',
      orderNumber: `ORD-${nextOrderNumber.value}`,
      createdAt: new Date(),
      ...orderData
    } as Order

    nextOrderNumber.value++
    orders.value.push(order)
    currentOrder.value = order
    return order
  }

  async function loadOrders(userId: string) {
    isLoading.value = true
    const { MOCK_ORDERS } = await import('../../backend-local/mocks/data')
    orders.value = MOCK_ORDERS.filter(o => o.userId === userId)
    isLoading.value = false
  }

  function rateOrder(orderId: string, rating: number, feedback?: string) {
    const order = orders.value.find(o => o.id === orderId)
    if (order) {
      order.rating = rating
      if (feedback) order.feedback = feedback
    }
  }

  return {
    orders,
    currentOrder,
    isLoading,
    nextOrderNumber,
    userOrders,
    createOrder,
    loadOrders,
    rateOrder
  }
})
