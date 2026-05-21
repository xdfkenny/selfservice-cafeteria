import { defineStore } from 'pinia'
import type { CartItem, Product } from '~/types'

const STORAGE_KEY = 'cic-kiosk-cart'

function loadCart(): CartItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveCart(items: CartItem[]) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  } catch {
    // Ignore storage errors
  }
}

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>(loadCart())
  const isOpen = ref(false)

  const itemCount = computed(() =>
    items.value.reduce((sum, item) => sum + item.quantity, 0)
  )

  const subtotal = computed(() =>
    items.value.reduce((sum, item) => {
      let price = item.product.price
      const portion = item.product.portionSizes?.find(p => p.name === item.portionSize)
      if (portion) {
        price *= (1 + portion.priceModifier)
      } else {
        if (item.portionSize === 'large') price *= 1.3
        if (item.portionSize === 'small') price *= 0.8
      }
      for (const cust of item.customizations) {
        const opt = item.product.customizations?.find(c => c.name === cust)
        if (opt) {
          price += opt.priceModifier
        }
      }
      return sum + (price * item.quantity)
    }, 0)
  )

  const totalCalories = computed(() =>
    items.value.reduce((sum, item) =>
      sum + (item.product.nutrition.calories * item.quantity), 0
    )
  )

  const totalNutrition = computed(() => ({
    calories: totalCalories.value,
    protein: items.value.reduce((sum, item) => sum + (item.product.nutrition.protein * item.quantity), 0),
    carbs: items.value.reduce((sum, item) => sum + (item.product.nutrition.carbs * item.quantity), 0),
    fat: items.value.reduce((sum, item) => sum + (item.product.nutrition.fat * item.quantity), 0)
  }))

  function addToCart(product: Product, quantity = 1, portionSize?: string, customizations: string[] = []) {
    const existing = items.value.find(item =>
      item.product.id === product.id &&
      item.portionSize === portionSize &&
      JSON.stringify([...item.customizations].sort()) === JSON.stringify([...customizations].sort())
    )
    if (existing) {
      existing.quantity += quantity
    } else {
      items.value.push({ product, quantity, portionSize, customizations })
    }
    saveCart(items.value)
  }

  function removeFromCart(productId: string) {
    const index = items.value.findIndex(item => item.product.id === productId)
    if (index > -1) {
      items.value.splice(index, 1)
      saveCart(items.value)
    }
  }

  function updateQuantity(productId: string, quantity: number) {
    if (quantity <= 0) {
      removeFromCart(productId)
      return
    }
    const item = items.value.find(item => item.product.id === productId)
    if (item) {
      item.quantity = quantity
      saveCart(items.value)
    }
  }

  function clearCart() {
    items.value = []
    saveCart([])
  }

  function toggleCart() {
    isOpen.value = !isOpen.value
  }

  return {
    items,
    isOpen,
    itemCount,
    subtotal,
    totalCalories,
    totalNutrition,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    toggleCart
  }
})
