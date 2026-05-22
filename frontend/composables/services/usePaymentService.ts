import type { User, Cart, Order, Discount, Transaction } from 'shared/types'

function hashPin(pin: string): string {
  let hash = 0
  for (let i = 0; i < pin.length; i++) {
    const char = pin.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash |= 0
  }
  return hash.toString(16)
}

const mockUsers: User[] = [
  {
    id: 'user-1',
    name: 'Alex Chen',
    grade: '10',
    photo: '/photos/alex.jpg',
    faceDescriptor: [0.12, 0.34, 0.56, 0.78, 0.91, 0.23, 0.45, 0.67],
    pinHash: hashPin('1234'),
    balance: 45.50,
    isSubsidized: true,
    dietaryRestrictions: ['vegetarian'],
    allergies: ['nuts'],
    createdAt: '2025-01-15T08:00:00Z',
    updatedAt: '2025-05-01T10:00:00Z',
  },
  {
    id: 'user-2',
    name: 'Jamie Smith',
    grade: '11',
    photo: '/photos/jamie.jpg',
    faceDescriptor: [0.22, 0.44, 0.66, 0.88, 0.11, 0.33, 0.55, 0.77],
    pinHash: hashPin('5678'),
    balance: 32.00,
    isSubsidized: false,
    dietaryRestrictions: [],
    allergies: ['dairy', 'gluten'],
    createdAt: '2025-02-20T09:00:00Z',
    updatedAt: '2025-04-15T11:00:00Z',
  },
  {
    id: 'user-3',
    name: 'Taylor Kim',
    grade: '9',
    photo: '/photos/taylor.jpg',
    faceDescriptor: [0.32, 0.54, 0.76, 0.98, 0.21, 0.43, 0.65, 0.87],
    pinHash: hashPin('9012'),
    balance: 67.25,
    isSubsidized: true,
    dietaryRestrictions: ['vegan', 'gluten-free'],
    allergies: ['soy'],
    createdAt: '2025-03-10T07:30:00Z',
    updatedAt: '2025-05-10T14:00:00Z',
  },
  {
    id: 'user-4',
    name: 'Jordan Lee',
    grade: '12',
    photo: '/photos/jordan.jpg',
    faceDescriptor: [0.42, 0.64, 0.86, 0.08, 0.31, 0.53, 0.75, 0.97],
    pinHash: hashPin('3456'),
    balance: 12.75,
    isSubsidized: false,
    dietaryRestrictions: ['halal'],
    allergies: ['seafood'],
    createdAt: '2025-01-05T06:00:00Z',
    updatedAt: '2025-05-05T09:00:00Z',
  },
]

const mockTransactions: Transaction[] = []

let orderCounter = 3

function generateOrderNumber(): string {
  orderCounter++
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  return `ORD-${date}-${String(orderCounter).padStart(4, '0')}`
}

const discountCodes: Record<string, { label: string; type: Discount['type']; percent: number }> = {
  BIRTHDAY: { label: 'Birthday Special', type: 'birthday', percent: 10 },
  HONORROLL: { label: 'Honor Roll Reward', type: 'promo', percent: 15 },
  WELCOME: { label: 'Welcome Discount', type: 'promo', percent: 5 },
}

export const usePaymentService = () => {
  const MODE = 'local' as 'local' | 'api'

  const simulateDelay = (ms = 300) => new Promise(resolve => setTimeout(resolve, ms))

  const processPayment = async (userId: string, cart: Cart): Promise<Order> => {
    if ((MODE as string) === 'api') {
      throw new Error('API mode not implemented')
    }

    await simulateDelay()

    if (!cart.items || cart.items.length === 0) {
      throw new Error('Cannot process payment for empty cart')
    }

    const user = mockUsers.find(u => u.id === userId)
    if (!user) {
      throw new Error(`User ${userId} not found`)
    }

    if (user.balance < cart.total) {
      throw new Error(
        `Insufficient balance. Available: $${user.balance.toFixed(2)}, Required: $${cart.total.toFixed(2)}`
      )
    }

    const balanceBefore = user.balance
    user.balance = Math.round((user.balance - cart.total) * 100) / 100

    const orderId = `order-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const now = new Date().toISOString()

    const order: Order = {
      id: orderId,
      userId,
      items: cart.items.map((item: any) => ({ ...item })),
      subtotal: cart.subtotal,
      discounts: cart.discounts ? cart.discounts.map((d: any) => ({ ...d })) : [],
      tax: cart.tax,
      total: cart.total,
      paymentMethod: 'balance',
      status: 'pending',
      orderNumber: generateOrderNumber(),
      createdAt: now,
    }

    const transaction: Transaction = {
      id: `txn-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      userId,
      orderId,
      type: 'purchase',
      amount: -cart.total,
      balanceBefore,
      balanceAfter: user.balance,
      createdAt: now,
    }

    mockTransactions.push(transaction)

    return order
  }

  const verifyPinForPayment = async (userId: string, pin: string): Promise<boolean> => {
    if ((MODE as string) === 'api') {
      throw new Error('API mode not implemented')
    }

    await simulateDelay()

    const user = mockUsers.find(u => u.id === userId)
    if (!user) {
      throw new Error(`User ${userId} not found`)
    }

    return hashPin(pin) === user.pinHash
  }

  const getRemainingBalance = async (userId: string): Promise<number> => {
    if ((MODE as string) === 'api') {
      throw new Error('API mode not implemented')
    }

    await simulateDelay()

    const user = mockUsers.find(u => u.id === userId)
    if (!user) {
      throw new Error(`User ${userId} not found`)
    }

    return user.balance
  }

  const applyDiscountCode = async (code: string, cart: Cart): Promise<Discount | null> => {
    if ((MODE as string) === 'api') {
      throw new Error('API mode not implemented')
    }

    await simulateDelay()

    const normalized = code.trim().toUpperCase()
    const discountInfo = discountCodes[normalized]

    if (!discountInfo) {
      return null
    }

    const amount = Math.round(cart.subtotal * (discountInfo.percent / 100) * 100) / 100

    const discount: Discount = {
      type: discountInfo.type,
      label: discountInfo.label,
      amount,
      code: normalized,
    }

    return discount
  }

  return { processPayment, verifyPinForPayment, getRemainingBalance, applyDiscountCode }
}
