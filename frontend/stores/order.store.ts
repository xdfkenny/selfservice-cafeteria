import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Order, OrderStatus, Cart } from 'shared/types/index'

export const useOrderStore = defineStore('order', () => {
  const currentOrder = ref<Order | null>(null)
  const orderHistory = ref<Order[]>([])
  const orderStatus = ref<Record<string, OrderStatus>>({})

  async function createOrder(userId: string, cart: Cart) {
  }

  async function fetchHistory(userId: string) {
  }

  async function rateOrder(orderId: string, rating: number) {
    const order = orderHistory.value.find((o: Order) => o.id === orderId)
    if (order) {
      order.rated = rating
    }
    if (currentOrder.value?.id === orderId) {
      currentOrder.value.rated = rating
    }
  }

  async function trackOrder(orderNumber: string) {
  }

  function setCurrentOrder(order: Order) {
    currentOrder.value = order
  }

  function clearCurrentOrder() {
    currentOrder.value = null
  }

  const orderNumber = computed(() => {
    return currentOrder.value?.orderNumber ?? null
  })

  const isOrderReady = computed(() => {
    return currentOrder.value?.status === 'ready'
  })

  const recentOrders = computed(() => {
    return [...orderHistory.value]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10)
  })

  return {
    currentOrder,
    orderHistory,
    orderStatus,
    createOrder,
    fetchHistory,
    rateOrder,
    trackOrder,
    setCurrentOrder,
    clearCurrentOrder,
    orderNumber,
    isOrderReady,
    recentOrders,
  }
})
