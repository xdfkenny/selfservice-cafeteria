import type { CartItem, Discount } from './cart'

export type PaymentMethod = 'balance' | 'split' | 'cash' | 'card'

export interface PaymentReference {
  provider: string
  status: 'approved' | 'declined'
  transactionId: string
  operationNumber?: string
  ticket?: string
  authorizationCode?: string
  responseCode?: number
  responseMessage?: string
  terminalId?: string
  commerceCode?: string
  amount?: number
  last4?: string
  cardBrand?: string
  cardType?: string
  accountingDate?: string
  processedAt: string
}

export interface Order {
  id: string
  userId: string
  items: CartItem[]
  subtotal: number
  discounts: Discount[]
  tax: number
  total: number
  paymentMethod: PaymentMethod
  paymentReference?: PaymentReference
  status: OrderStatus
  orderNumber: string
  idempotencyKey?: string
  createdAt: string
  rated?: number
  receiptUrl?: string
}

export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'picked-up' | 'cancelled' | 'refunded'
