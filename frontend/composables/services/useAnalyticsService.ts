import type { Product, Order, SalesAnalytics } from 'shared/types'

const mockProducts: Product[] = [
  {
    id: 'prod-1',
    name: { en: 'Grilled Chicken', zh: '烤鸡' },
    description: { en: 'Herb-marinated grilled chicken breast', zh: '香草腌制烤鸡胸肉' },
    price: 5.50,
    category: 'hot-meals',
    image: '/images/grilled-chicken.jpg',
    stock: 20,
    portionSizes: [
      { key: 'regular', label: { en: 'Regular', zh: '标准' }, priceModifier: 0 },
      { key: 'large', label: { en: 'Large', zh: '大份' }, priceModifier: 2.00 },
    ],
    allergens: [],
    dietary: ['gluten-free', 'low-sodium'],
    nutrition: { calories: 350, protein: 42, carbs: 10, fat: 16, sodium: 480, sugar: 1 },
    isMealOfTheDay: true,
    isCombo: false,
    preparationTimeMinutes: 10,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-04-01T00:00:00Z',
  },
  {
    id: 'prod-2',
    name: { en: 'Caesar Salad', zh: '凯撒沙拉' },
    description: { en: 'Fresh romaine lettuce with parmesan', zh: '新鲜罗马生菜配帕玛森芝士' },
    price: 4.50,
    category: 'cold-meals',
    image: '/images/caesar-salad.jpg',
    stock: 15,
    portionSizes: [
      { key: 'regular', label: { en: 'Regular', zh: '标准' }, priceModifier: 0 },
    ],
    allergens: ['dairy', 'gluten'],
    dietary: ['vegetarian'],
    nutrition: { calories: 280, protein: 12, carbs: 18, fat: 20, sodium: 520, sugar: 4 },
    isMealOfTheDay: false,
    isCombo: false,
    preparationTimeMinutes: 5,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-04-01T00:00:00Z',
  },
  {
    id: 'prod-3',
    name: { en: 'Chocolate Chip Cookie', zh: '巧克力曲奇' },
    description: { en: 'Soft-baked cookie with dark chocolate chips', zh: '软烤黑巧克力曲奇' },
    price: 1.50,
    category: 'snacks',
    image: '/images/cookie.jpg',
    stock: 50,
    portionSizes: [
      { key: 'small', label: { en: '1 pc', zh: '1块' }, priceModifier: 0 },
      { key: 'regular', label: { en: '3 pcs', zh: '3块' }, priceModifier: 2.50 },
    ],
    allergens: ['gluten', 'dairy', 'eggs'],
    dietary: ['vegetarian'],
    nutrition: { calories: 180, protein: 3, carbs: 26, fat: 8, sodium: 120, sugar: 14 },
    isMealOfTheDay: false,
    isCombo: false,
    preparationTimeMinutes: 1,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-04-01T00:00:00Z',
  },
  {
    id: 'prod-4',
    name: { en: 'Orange Juice', zh: '橙汁' },
    description: { en: 'Freshly squeezed orange juice', zh: '鲜榨橙汁' },
    price: 2.00,
    category: 'beverages',
    image: '/images/orange-juice.jpg',
    stock: 30,
    portionSizes: [
      { key: 'small', label: { en: 'Small', zh: '小杯' }, priceModifier: 0 },
      { key: 'regular', label: { en: 'Regular', zh: '中杯' }, priceModifier: 0.50 },
      { key: 'large', label: { en: 'Large', zh: '大份' }, priceModifier: 1.00 },
    ],
    allergens: [],
    dietary: ['vegan', 'gluten-free', 'low-sodium', 'low-sugar'],
    nutrition: { calories: 120, protein: 2, carbs: 28, fat: 0, sodium: 5, sugar: 22 },
    isMealOfTheDay: false,
    isCombo: false,
    preparationTimeMinutes: 2,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-04-01T00:00:00Z',
  },
  {
    id: 'prod-5',
    name: { en: 'Chocolate Brownie', zh: '巧克力布朗尼' },
    description: { en: 'Rich fudge brownie with walnuts', zh: '浓郁核桃巧克力布朗尼' },
    price: 2.50,
    category: 'desserts',
    image: '/images/brownie.jpg',
    stock: 10,
    portionSizes: [
      { key: 'regular', label: { en: 'Regular', zh: '标准' }, priceModifier: 0 },
    ],
    allergens: ['gluten', 'dairy', 'eggs', 'nuts'],
    dietary: ['vegetarian'],
    nutrition: { calories: 320, protein: 4, carbs: 40, fat: 18, sodium: 150, sugar: 28 },
    isMealOfTheDay: false,
    isCombo: false,
    preparationTimeMinutes: 1,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-04-01T00:00:00Z',
  },
  {
    id: 'prod-6',
    name: { en: 'Beef Noodle Soup', zh: '牛肉面' },
    description: { en: 'Hand-pulled noodles in beef broth', zh: '手工拉面牛肉汤' },
    price: 6.00,
    category: 'hot-meals',
    image: '/images/beef-noodle.jpg',
    stock: 0,
    portionSizes: [
      { key: 'regular', label: { en: 'Regular', zh: '标准' }, priceModifier: 0 },
      { key: 'large', label: { en: 'Large', zh: '大份' }, priceModifier: 2.50 },
    ],
    allergens: ['gluten', 'soy'],
    dietary: ['low-sugar'],
    nutrition: { calories: 480, protein: 28, carbs: 62, fat: 14, sodium: 890, sugar: 3 },
    isMealOfTheDay: false,
    isCombo: true,
    comboItems: ['prod-4'],
    preparationTimeMinutes: 12,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-04-01T00:00:00Z',
  },
  {
    id: 'prod-7',
    name: { en: 'Fruit Cup', zh: '水果杯' },
    description: { en: 'Seasonal fresh fruit assortment', zh: '时令鲜果拼盘' },
    price: 3.00,
    category: 'cold-meals',
    image: '/images/fruit-cup.jpg',
    stock: 3,
    portionSizes: [
      { key: 'small', label: { en: 'Small', zh: '小杯' }, priceModifier: 0 },
      { key: 'regular', label: { en: 'Regular', zh: '中杯' }, priceModifier: 1.00 },
    ],
    allergens: [],
    dietary: ['vegan', 'gluten-free', 'low-sodium', 'low-fat', 'low-sugar'],
    nutrition: { calories: 90, protein: 1, carbs: 22, fat: 0, sodium: 3, sugar: 16 },
    isMealOfTheDay: false,
    isCombo: false,
    preparationTimeMinutes: 3,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-04-01T00:00:00Z',
  },
  {
    id: 'prod-8',
    name: { en: 'Milk', zh: '牛奶' },
    description: { en: 'Fresh whole milk', zh: '新鲜全脂牛奶' },
    price: 1.50,
    category: 'beverages',
    image: '/images/milk.jpg',
    stock: 25,
    portionSizes: [
      { key: 'small', label: { en: 'Small', zh: '小杯' }, priceModifier: 0 },
      { key: 'regular', label: { en: 'Regular', zh: '中杯' }, priceModifier: 0.50 },
    ],
    allergens: ['dairy'],
    dietary: ['gluten-free', 'low-sodium'],
    nutrition: { calories: 150, protein: 8, carbs: 12, fat: 8, sodium: 120, sugar: 12 },
    isMealOfTheDay: false,
    isCombo: false,
    preparationTimeMinutes: 1,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-04-01T00:00:00Z',
  },
]

const mockOrders: Order[] = [
  {
    id: 'order-1',
    userId: 'user-1',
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
  },
  {
    id: 'order-2',
    userId: 'user-1',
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
    userId: 'user-2',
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
  },
  {
    id: 'order-4',
    userId: 'user-2',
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
    userId: 'user-3',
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

export const useAnalyticsService = () => {
  const MODE = 'local' as 'local' | 'api'

  const simulateDelay = (ms = 300) => new Promise(resolve => setTimeout(resolve, ms))

  const getSalesAnalytics = async (): Promise<SalesAnalytics> => {
    if ((MODE as string) === 'api') {
      throw new Error('API mode not implemented')
    }

    await simulateDelay()

    const hourlyVolume = Array.from({ length: 12 }, (_, i) => {
      const hour = i + 7
      const ordersInHour = mockOrders.filter(o => {
        const h = new Date(o.createdAt).getHours()
        return h === hour
      })
      return { hour, count: ordersInHour.length + Math.floor(Math.random() * 3) }
    })

    const categoryRevenue = new Map<string, { revenue: number; count: number }>()
    for (const order of mockOrders) {
      if (order.status === 'cancelled' || order.status === 'refunded') continue
      for (const item of order.items) {
        const product = mockProducts.find(p => p.id === item.productId)
        const cat = product?.category ?? 'unknown'
        const existing = categoryRevenue.get(cat) ?? { revenue: 0, count: 0 }
        existing.revenue += item.unitPrice * item.quantity
        existing.count += item.quantity
        categoryRevenue.set(cat, existing)
      }
    }
    const salesByCategory = Array.from(categoryRevenue.entries()).map(([category, data]) => ({
      category,
      revenue: Math.round(data.revenue * 100) / 100,
      count: data.count,
    }))

    const itemCount = new Map<string, { productId: string; name: string; count: number }>()
    for (const order of mockOrders) {
      if (order.status === 'cancelled' || order.status === 'refunded') continue
      for (const item of order.items) {
        const key = item.productId
        const existing = itemCount.get(key) ?? {
          productId: item.productId,
          name: item.name.en ?? item.name.zh ?? item.productId,
          count: 0,
        }
        existing.count += item.quantity
        itemCount.set(key, existing)
      }
    }
    const popularItems = Array.from(itemCount.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)

    const lowStockAlerts = mockProducts
      .filter(p => p.stock > 0 && p.stock <= 5)
      .map(p => ({
        productId: p.id,
        name: p.name.en ?? p.name.zh ?? p.id,
        stock: p.stock,
      }))

    return { hourlyVolume, salesByCategory, popularItems, lowStockAlerts }
  }

  const submitFeedback = async (userId: string, feedback: string, rating: number): Promise<boolean> => {
    if ((MODE as string) === 'api') {
      throw new Error('API mode not implemented')
    }

    await simulateDelay()

    if (!feedback || feedback.trim().length === 0) {
      throw new Error('Feedback cannot be empty')
    }
    if (rating < 1 || rating > 5) {
      throw new Error('Rating must be between 1 and 5')
    }

    return true
  }

  return { getSalesAnalytics, submitFeedback }
}
