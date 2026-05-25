import type { Cart, Order, OrderStatus } from 'shared/types'

const mockOrders: Order[] = [
  {
    id: 'order-1',
    userId: 'user-001',
    items: [
      {
        productId: 'prod-1',
        name: { en: 'Grilled Chicken', zh: '烤鸡' },
        image: '/images/grilled-chicken.jpg',
        portion: 'regular',
        quantity: 1,
        unitPrice: 5.50,
        customizations: [],
        allergens: [],
        nutrition: { calories: 350, protein: 42, carbs: 10, fat: 16, sodium: 480, sugar: 1 },
      },
    ],
    subtotal: 5.50,
    discounts: [],
    tax: 0.28,
    total: 5.78,
    paymentMethod: 'balance',
    status: 'picked-up',
    orderNumber: 'ORD-20250510-0001',
    createdAt: '2025-05-10T12:00:00Z',
    rated: 4,
    receiptUrl: '/receipts/order-1.pdf',
  },
  {
    id: 'order-2',
    userId: 'user-001',
    items: [
      {
        productId: 'prod-4',
        name: { en: 'Orange Juice', zh: '橙汁' },
        image: '/images/orange-juice.jpg',
        portion: 'regular',
        quantity: 2,
        unitPrice: 2.50,
        customizations: [],
        allergens: [],
        nutrition: { calories: 120, protein: 2, carbs: 28, fat: 0, sodium: 5, sugar: 22 },
      },
    ],
    subtotal: 5.00,
    discounts: [],
    tax: 0.25,
    total: 5.25,
    paymentMethod: 'balance',
    status: 'pending',
    orderNumber: 'ORD-20250512-0002',
    createdAt: '2025-05-12T08:30:00Z',
  },
  {
    id: 'order-3',
    userId: 'user-002',
    items: [
      {
        productId: 'prod-6',
        name: { en: 'Beef Noodle Soup', zh: '牛肉面' },
        image: '/images/beef-noodle.jpg',
        portion: 'regular',
        quantity: 1,
        unitPrice: 6.00,
        customizations: [],
        allergens: ['gluten', 'soy'],
        nutrition: { calories: 480, protein: 28, carbs: 62, fat: 14, sodium: 890, sugar: 3 },
      },
    ],
    subtotal: 6.00,
    discounts: [],
    tax: 0.30,
    total: 6.30,
    paymentMethod: 'balance',
    status: 'ready',
    orderNumber: 'ORD-20250511-0003',
    createdAt: '2025-05-11T12:30:00Z',
    receiptUrl: '/receipts/order-3.pdf',
  },
  {
    id: 'order-4',
    userId: 'user-002',
    items: [
      {
        productId: 'prod-2',
        name: { en: 'Caesar Salad', zh: '凯撒沙拉' },
        image: '/images/caesar-salad.jpg',
        portion: 'regular',
        quantity: 1,
        unitPrice: 4.50,
        customizations: [],
        allergens: ['dairy', 'gluten'],
        nutrition: { calories: 280, protein: 12, carbs: 18, fat: 20, sodium: 520, sugar: 4 },
      },
    ],
    subtotal: 4.50,
    discounts: [],
    tax: 0.23,
    total: 4.73,
    paymentMethod: 'balance',
    status: 'cancelled',
    orderNumber: 'ORD-20250509-0004',
    createdAt: '2025-05-09T14:00:00Z',
  },
  {
    id: 'order-5',
    userId: 'user-003',
    items: [
      {
        productId: 'prod-3',
        name: { en: 'Chocolate Chip Cookie', zh: '巧克力曲奇' },
        image: '/images/cookie.jpg',
        portion: 'regular',
        quantity: 2,
        unitPrice: 4.00,
        customizations: [],
        allergens: ['gluten', 'dairy', 'eggs'],
        nutrition: { calories: 180, protein: 3, carbs: 26, fat: 8, sodium: 120, sugar: 14 },
      },
    ],
    subtotal: 8.00,
    discounts: [],
    tax: 0.40,
    total: 8.40,
    paymentMethod: 'balance',
    status: 'preparing',
    orderNumber: 'ORD-20250512-0005',
    createdAt: '2025-05-12T11:15:00Z',
  },
]

let orderCounter = mockOrders.length

function generateOrderNumber(): string {
  orderCounter++
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  return `ORD-${date}-${String(orderCounter).padStart(4, '0')}`
}

export const useOrderService = () => {
  const MODE = 'local' as 'local' | 'api'

  const simulateDelay = (ms = 300) => new Promise(resolve => setTimeout(resolve, ms))

  const createOrder = async (userId: string, cart: Cart): Promise<Order> => {
    if ((MODE as string) === 'api') {
      throw new Error('API mode not implemented')
    }

    await simulateDelay()

    if (!cart.items || cart.items.length === 0) {
      throw new Error('Cannot create order with empty cart')
    }

    const order: Order = {
      id: `order-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      userId,
      items: cart.items.map((item: any) => ({ ...item })),
      subtotal: cart.subtotal,
      discounts: cart.discounts ? cart.discounts.map((d: any) => ({ ...d })) : [],
      tax: cart.tax,
      total: cart.total,
      paymentMethod: 'balance',
      status: 'pending',
      orderNumber: generateOrderNumber(),
      createdAt: new Date().toISOString(),
    }

    mockOrders.push(order)
    return { ...order }
  }

  const getOrder = async (orderId: string): Promise<Order | null> => {
    if ((MODE as string) === 'api') {
      throw new Error('API mode not implemented')
    }

    await simulateDelay()

    const order = mockOrders.find(o => o.id === orderId)
    return order ? { ...order } : null
  }

  const getReceipts = async (userId: string): Promise<Order[]> => {
    if ((MODE as string) === 'api') {
      throw new Error('API mode not implemented')
    }

    await simulateDelay()

    return mockOrders
      .filter(o => o.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map(o => ({ ...o }))
  }

  const rateOrder = async (orderId: string, rating: number): Promise<boolean> => {
    if ((MODE as string) === 'api') {
      throw new Error('API mode not implemented')
    }

    await simulateDelay()

    if (rating < 1 || rating > 5) {
      throw new Error('Rating must be between 1 and 5')
    }

    const order = mockOrders.find(o => o.id === orderId)
    if (!order) {
      throw new Error(`Order ${orderId} not found`)
    }

    order.rated = rating
    return true
  }

  const getOrderStatus = async (orderNumber: string): Promise<string> => {
    if ((MODE as string) === 'api') {
      throw new Error('API mode not implemented')
    }

    await simulateDelay()

    const order = mockOrders.find(o => o.orderNumber === orderNumber)
    if (!order) {
      throw new Error(`Order ${orderNumber} not found`)
    }

    return order.status
  }

  return { createOrder, getOrder, getReceipts, rateOrder, getOrderStatus }
}
