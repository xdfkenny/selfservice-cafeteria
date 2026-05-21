import type { CartItem, PreOrder, PreOrderPeriod } from '~/types'

const STORAGE_KEY = 'cic-kiosk-preorders'

function loadPreOrders(): PreOrder[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.map((p: PreOrder) => ({
      ...p,
      createdAt: new Date(p.createdAt)
    }))
  } catch {
    return []
  }
}

function savePreOrders(orders: PreOrder[]) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orders))
  } catch {
    // Ignore storage errors
  }
}

export function usePreOrder() {
  const preOrders = ref<PreOrder[]>(loadPreOrders())

  const upcomingPreOrders = computed(() =>
    preOrders.value
      .filter(o => o.status === 'pending' || o.status === 'confirmed')
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  )

  function addPreOrder(items: CartItem[], date: Date, period: PreOrderPeriod) {
    const preOrder: PreOrder = {
      id: `preorder-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: date.toISOString(),
      period,
      items: JSON.parse(JSON.stringify(items)),
      status: 'pending',
      createdAt: new Date()
    }
    preOrders.value.push(preOrder)
    savePreOrders(preOrders.value)
    return preOrder
  }

  function getUpcomingPreOrders(): PreOrder[] {
    return upcomingPreOrders.value
  }

  function cancelPreOrder(id: string) {
    const order = preOrders.value.find(o => o.id === id)
    if (order) {
      order.status = 'cancelled'
      savePreOrders(preOrders.value)
    }
  }

  function isProductInPreOrder(productId: string): boolean {
    return upcomingPreOrders.value.some(order =>
      order.items.some(item => item.product.id === productId)
    )
  }

  return {
    preOrders,
    upcomingPreOrders,
    addPreOrder,
    getUpcomingPreOrders,
    cancelPreOrder,
    isProductInPreOrder
  }
}
