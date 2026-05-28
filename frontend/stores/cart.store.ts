import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { CartItem, Discount, Product } from 'shared/types/index'

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>([])
  const discounts = ref<Discount[]>([])

  function addItem(product: Product, portion: 'small' | 'regular' | 'large', customizations?: string[]) {
    const portionSize = product.portionSizes.find((p: { key: string }) => p.key === portion)
    const unitPrice = product.price + (portionSize?.priceModifier ?? 0)

    const existing = items.value.find(
      (i: CartItem) => i.productId === product.id && i.portion === portion
    )

    if (existing) {
      existing.quantity++
    } else {
      items.value.push({
        productId: product.id,
        name: product.name,
        image: product.image,
        portion,
        quantity: 1,
        unitPrice,
        customizations: customizations ?? [],
        allergens: product.allergens,
        nutrition: product.nutrition,
      })
    }
  }

  function removeItem(productId: string) {
    items.value = items.value.filter((i: CartItem) => i.productId !== productId)
  }

  function updateQuantity(productId: string, qty: number) {
    const item = items.value.find((i: CartItem) => i.productId === productId)
    if (item) {
      if (qty <= 0) {
        removeItem(productId)
      } else {
        item.quantity = qty
      }
    }
  }

  function clearCart() {
    items.value = []
    discounts.value = []
  }

  function applyDiscount(code: string) {
    const discountMap: Record<string, { type: Discount['type']; label: string; rate: number }> = {
      'STUDENT10': { type: 'promo', label: 'Student Discount 10%', rate: 0.10 },
      'LUNCH20': { type: 'promo', label: 'Lunch Special 20%', rate: 0.20 },
    }
    const entry = discountMap[code.toUpperCase()]
    if (!entry) {
      throw new Error('Invalid discount code')
    }
    const amount = Math.round(subtotal.value * entry.rate * 100) / 100
    discounts.value.push({
      type: entry.type,
      label: entry.label,
      amount,
      code: code.toUpperCase(),
    })
  }

  function removeDiscount(index: number) {
    discounts.value.splice(index, 1)
  }

  const subtotal = computed(() => {
    return items.value.reduce((sum: number, item: CartItem) => sum + item.unitPrice * item.quantity, 0)
  })

  const totalCalories = computed(() => {
    return items.value.reduce((sum: number, item: CartItem) => sum + item.nutrition.calories * item.quantity, 0)
  })

  const totalProtein = computed(() => {
    return items.value.reduce((sum: number, item: CartItem) => sum + item.nutrition.protein * item.quantity, 0)
  })

  const totalCarbs = computed(() => {
    return items.value.reduce((sum: number, item: CartItem) => sum + item.nutrition.carbs * item.quantity, 0)
  })

  const totalFat = computed(() => {
    return items.value.reduce((sum: number, item: CartItem) => sum + item.nutrition.fat * item.quantity, 0)
  })

  const total = computed(() => {
    const discountTotal = discounts.value.reduce((sum: number, d: Discount) => sum + d.amount, 0)
    return Math.max(0, subtotal.value - discountTotal)
  })

  const itemCount = computed(() => {
    return items.value.reduce((sum: number, item: CartItem) => sum + item.quantity, 0)
  })

  const isCartEmpty = computed(() => {
    return items.value.length === 0
  })

  const exceedsDailyCalorieLimit = (limit = 2000) => {
    return totalCalories.value > limit
  }

  return {
    items,
    discounts,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    applyDiscount,
    removeDiscount,
    subtotal,
    totalCalories,
    totalProtein,
    totalCarbs,
    totalFat,
    total,
    itemCount,
    isCartEmpty,
    exceedsDailyCalorieLimit,
  }
})
