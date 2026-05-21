import { defineStore } from 'pinia'
import type { User, Product, Order, Transaction } from '../../shared/types'

// Re-export types for shared usage
export type { User, Product, Order, Transaction }

// Shared store factory for backend-local usage
export function createMockStore() {
  return {
    users: [] as User[],
    products: [] as Product[],
    orders: [] as Order[],
    transactions: [] as Transaction[]
  }
}
