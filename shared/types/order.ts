import type { CartItem, Discount } from './cart'

export interface Order {
  id: string
  userId: string
  items: CartItem[]
  subtotal: number
  discounts: Discount[]
  tax: number
  total: number
  paymentMethod: 'balance' | 'split' | 'cash'
  status: OrderStatus
  orderNumber: string
  createdAt: string
  rated?: number
  receiptUrl?: string
}

export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'picked-up' | 'cancelled' | 'refunded'
