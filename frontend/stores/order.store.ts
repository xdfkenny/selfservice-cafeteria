import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Order, OrderStatus, Cart } from 'shared/types/index'
import { useOrderService } from '~/composables/services/useOrderService'

export const useOrderStore = defineStore('order', () => {
  const orderService = useOrderService()
  const currentOrder = ref<Order | null>(null)
  const orderHistory = ref<Order[]>([])
  const orderStatus = ref<Record<string, OrderStatus>>({})

  async function createOrder(userId: string, cart: Cart) {
    const order = await orderService.createOrder(userId, cart)
    currentOrder.value = order
    orderHistory.value.unshift(order)
    orderStatus.value[order.orderNumber] = order.status
    return order
  }

  async function createCardOrder(cart: Cart, userId?: string) {
    const order = await orderService.createCardOrder(cart, userId)
    currentOrder.value = order
    orderHistory.value.unshift(order)
    orderStatus.value[order.orderNumber] = order.status
    return order
  }

  async function fetchHistory(userId: string) {
    orderHistory.value = await orderService.getReceipts(userId)
    return orderHistory.value
  }

  async function rateOrder(orderId: string, rating: number) {
    const success = await orderService.rateOrder(orderId, rating)
    if (!success) {
      throw new Error('Failed to rate order')
    }
    const order = orderHistory.value.find((o: Order) => o.id === orderId)
    if (order) {
      order.rated = rating
    }
    if (currentOrder.value?.id === orderId) {
      currentOrder.value.rated = rating
    }
  }

  async function fetchOrder(orderId: string) {
    const order = await orderService.getOrder(orderId)
    currentOrder.value = order
    return order
  }

  async function trackOrder(orderNumber: string) {
    const status = await orderService.getOrderStatus(orderNumber)
    orderStatus.value[orderNumber] = status as OrderStatus
    return status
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
    createCardOrder,
    fetchOrder,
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
