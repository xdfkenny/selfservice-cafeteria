import type { Cart, Order, OrderStatus } from 'shared/types'

export const useOrderService = () => {
  const createOrder = async (userId: string, cart: Cart): Promise<Order> => {
    return $fetch<Order>('/api/orders', {
      method: 'POST',
      body: { userId, cart },
    })
  }

  const createCardOrder = async (cart: Cart, userId?: string): Promise<Order> => {
    return $fetch<Order>('/api/payments/card/sale', {
      method: 'POST',
      body: { userId, cart },
    })
  }

  const getOrder = async (orderId: string): Promise<Order | null> => {
    return $fetch<Order>(`/api/orders/${orderId}`).catch(() => null)
  }

  const getReceipts = async (userId: string): Promise<Order[]> => {
    return $fetch<Order[]>(`/api/orders/user/${userId}`)
  }

  const rateOrder = async (orderId: string, rating: number): Promise<boolean> => {
    const result = await $fetch<{ ok: boolean }>(`/api/orders/${orderId}/rating`, {
      method: 'POST',
      body: { rating },
    })
    return result.ok
  }

  const getOrderStatus = async (orderNumber: string): Promise<string> => {
    const result = await $fetch<{ status: OrderStatus }>(`/api/orders/status/${orderNumber}`)
    return result.status
  }

  return { createOrder, createCardOrder, getOrder, getReceipts, rateOrder, getOrderStatus }
}
