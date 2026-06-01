import type { Product, Order, User } from 'shared/types'
import type { FaceRecord } from './faceDb'

export interface AdminSettings {
  kioskName: string
  language: string
  timezone: string
}

export interface AdminProduct {
  id: string
  name: string  // display name (not i18n)
  price: number
  category: string
  stock: number
  active: boolean
  image: string
  createdAt: string
  updatedAt: string
}

export interface AdminOrder {
  id: string
  orderNumber: string
  userId: string
  userName: string
  items: number  // count
  total: number
  status: string
  paymentMethod: string
  createdAt: string
}

export interface AdminUser {
  id: string
  name: string
  grade: string
  balance: number
  active: boolean
  faceStatus: 'arcface' | 'legacy' | 'none'
  createdAt: string
}

export const mockProducts: AdminProduct[] = [
  { id: 'p1', name: 'Pizza Slice', price: 3.00, category: 'hot-meals', stock: 24, active: true, image: '/images/products/pizza.svg', createdAt: '2025-01-15T08:00:00Z', updatedAt: '2025-05-01T10:00:00Z' },
  { id: 'p2', name: 'Chicken Wrap', price: 3.50, category: 'hot-meals', stock: 18, active: true, image: '/images/products/wrap.svg', createdAt: '2025-01-15T08:00:00Z', updatedAt: '2025-05-01T10:00:00Z' },
  { id: 'p3', name: 'Fruit Cup', price: 2.50, category: 'cold-meals', stock: 30, active: true, image: '/images/products/fruit.svg', createdAt: '2025-01-15T08:00:00Z', updatedAt: '2025-05-01T10:00:00Z' },
  { id: 'p4', name: 'Chocolate Milk', price: 1.50, category: 'beverages', stock: 40, active: true, image: '/images/products/milk.svg', createdAt: '2025-01-15T08:00:00Z', updatedAt: '2025-05-01T10:00:00Z' },
  { id: 'p5', name: 'Veggie Salad', price: 3.50, category: 'cold-meals', stock: 15, active: true, image: '/images/products/salad.svg', createdAt: '2025-01-15T08:00:00Z', updatedAt: '2025-05-01T10:00:00Z' },
  { id: 'p6', name: 'Turkey Sandwich', price: 3.25, category: 'cold-meals', stock: 20, active: true, image: '/images/products/sandwich.svg', createdAt: '2025-01-15T08:00:00Z', updatedAt: '2025-05-01T10:00:00Z' },
  { id: 'p7', name: 'Apple Juice', price: 1.25, category: 'beverages', stock: 50, active: true, image: '/images/products/juice.svg', createdAt: '2025-01-15T08:00:00Z', updatedAt: '2025-05-01T10:00:00Z' },
  { id: 'p8', name: 'Cookies Pack', price: 1.75, category: 'snacks', stock: 35, active: false, image: '/images/products/cookies.svg', createdAt: '2025-01-15T08:00:00Z', updatedAt: '2025-05-10T14:00:00Z' },
  { id: 'p9', name: 'Spaghetti Bolognese', price: 4.00, category: 'hot-meals', stock: 12, active: true, image: '/images/products/pasta.svg', createdAt: '2025-01-15T08:00:00Z', updatedAt: '2025-05-01T10:00:00Z' },
  { id: 'p10', name: 'Yogurt Cup', price: 2.00, category: 'snacks', stock: 22, active: true, image: '/images/products/yogurt.svg', createdAt: '2025-01-15T08:00:00Z', updatedAt: '2025-05-01T10:00:00Z' },
]

export const mockOrders: AdminOrder[] = [
  { id: 'o1', orderNumber: '042', userId: 'user-1', userName: 'Alex Chen', items: 2, total: 4.50, status: 'picked-up', paymentMethod: 'balance', createdAt: '2026-05-27T10:15:22Z' },
  { id: 'o2', orderNumber: '043', userId: 'user-2', userName: 'Jamie Smith', items: 1, total: 3.50, status: 'ready', paymentMethod: 'balance', createdAt: '2026-05-27T10:18:44Z' },
  { id: 'o3', orderNumber: '044', userId: 'user-3', userName: 'Taylor Kim', items: 3, total: 7.00, status: 'preparing', paymentMethod: 'split', createdAt: '2026-05-27T10:21:10Z' },
  { id: 'o4', orderNumber: '045', userId: 'user-4', userName: 'Jordan Lee', items: 1, total: 1.50, status: 'pending', paymentMethod: 'cash', createdAt: '2026-05-27T10:25:01Z' },
  { id: 'o5', orderNumber: '046', userId: 'user-1', userName: 'Alex Chen', items: 2, total: 5.25, status: 'preparing', paymentMethod: 'balance', createdAt: '2026-05-27T10:32:40Z' },
  { id: 'o6', orderNumber: '041', userId: 'user-2', userName: 'Jamie Smith', items: 1, total: 3.00, status: 'cancelled', paymentMethod: 'balance', createdAt: '2026-05-27T10:10:05Z' },
]

export const mockAdminUsers: AdminUser[] = [
  { id: 'user-1', name: 'Alex Chen', grade: '10', balance: 45.50, active: true, faceStatus: 'arcface', createdAt: '2025-01-15T08:00:00Z' },
  { id: 'user-2', name: 'Jamie Smith', grade: '11', balance: 32.00, active: true, faceStatus: 'arcface', createdAt: '2025-02-20T09:00:00Z' },
  { id: 'user-3', name: 'Taylor Kim', grade: '9', balance: 67.25, active: true, faceStatus: 'legacy', createdAt: '2025-03-10T07:30:00Z' },
  { id: 'user-4', name: 'Jordan Lee', grade: '12', balance: 12.75, active: false, faceStatus: 'none', createdAt: '2025-01-05T06:00:00Z' },
  { id: 'user-5', name: 'Sofia Martinez', grade: '10', balance: 55.00, active: true, faceStatus: 'arcface', createdAt: '2025-04-01T08:00:00Z' },
]

export const defaultAdminSettings: AdminSettings = {
  kioskName: 'Kiosk #1',
  language: 'es',
  timezone: 'America/Caracas',
}
