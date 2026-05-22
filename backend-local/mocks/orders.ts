import { faker } from '@faker-js/faker'
import type { Order, CartItem } from '../../shared/types'
import { mockProducts } from './products'

const userIds = Array.from({ length: 22 }, (_, i) => `user-${String(i + 1).padStart(3, '0')}`)

const statusPool: Order['status'][] = ['ready', 'picked-up', 'picked-up', 'picked-up', 'cancelled']
const paymentPool: Order['paymentMethod'][] = ['balance', 'balance', 'balance', 'split', 'cash']
const portions: CartItem['portion'][] = ['small', 'regular', 'regular', 'large']

function pickCartItems(): { items: CartItem[]; subtotal: number } {
  const count = faker.number.int({ min: 1, max: 4 })
  const selected = faker.helpers.arrayElements(mockProducts, count)
  const items: CartItem[] = selected.map(p => {
    const qty = faker.number.int({ min: 1, max: 3 })
    const portion = faker.helpers.arrayElement(portions)
    const portionSize = p.portionSizes.find(ps => ps.key === portion)
    const unitPrice = p.price + (portionSize?.priceModifier ?? 0)
    return {
      productId: p.id,
      name: p.name,
      image: p.image,
      portion,
      quantity: qty,
      unitPrice,
      customizations: faker.helpers.arrayElements(
        (p.customizations ?? []).map(c => c.id),
        faker.number.int({ min: 0, max: 2 })
      ),
      allergens: [...p.allergens],
      nutrition: { ...p.nutrition },
    }
  })
  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0)
  return { items, subtotal }
}

export const mockOrders: Order[] = Array.from({ length: 50 }, (_, i) => {
  const id = `ord-${String(i + 1).padStart(3, '0')}`
  const userId = faker.helpers.arrayElement(userIds)
  const { items, subtotal } = pickCartItems()

  const isSubsidized = Math.random() < 0.15
  const discounts: Order['discounts'] = []

  if (isSubsidized) {
    discounts.push({ type: 'subsidized', label: 'Subsidized Meal', amount: Math.round(subtotal * 0.3) })
  }
  if (Math.random() < 0.1) {
    discounts.push({ type: 'promo', label: 'Daily Promotion', amount: Math.round(subtotal * 0.1), code: 'PROMO10' })
  }

  const discountTotal = discounts.reduce((s, d) => s + d.amount, 0)
  const taxable = subtotal - discountTotal
  const tax = Math.round(taxable * 0.08)
  const total = taxable + tax

  const daysAgo = faker.number.int({ min: 0, max: 29 })
  const createdAt = new Date(Date.now() - daysAgo * 86400000 - faker.number.int({ min: 0, max: 86399999 })).toISOString()

  const status = faker.helpers.arrayElement(statusPool)
  const order: Order = {
    id,
    userId,
    items,
    subtotal,
    discounts,
    tax,
    total,
    paymentMethod: faker.helpers.arrayElement(paymentPool),
    status,
    orderNumber: String(i + 1).padStart(4, '0'),
    createdAt,
  }

  if (status === 'picked-up' && Math.random() < 0.65) {
    order.rated = faker.number.int({ min: 1, max: 5 })
  }

  return order
})

export function getMockOrders(): Order[] {
  return mockOrders
}
