import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Cart, CartItem, Discount, Product } from 'shared/types/index'

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>([])
  const discounts = ref<Discount[]>([])
  const taxRate = 0.16

  function normalizeCustomizations(customizations?: string[]) {
    return [...(customizations ?? [])]
      .map((customization) => customization.trim())
      .filter(Boolean)
      .sort((left, right) => left.localeCompare(right))
  }

  function buildLineKey(productId: string, portion: CartItem['portion'], customizations?: string[]) {
    return JSON.stringify([productId, portion, normalizeCustomizations(customizations)])
  }

  function getLineId(item: Pick<CartItem, 'productId' | 'portion' | 'customizations' | 'lineId'>) {
    return item.lineId || buildLineKey(item.productId, item.portion, item.customizations)
  }

  function addItem(product: Product, portion: 'small' | 'regular' | 'large', customizations?: string[]) {
    const portionSize = product.portionSizes.find((p: { key: string }) => p.key === portion)
    const unitPrice = product.price + (portionSize?.priceModifier ?? 0)
    const normalizedCustomizations = normalizeCustomizations(customizations)
    const lineId = buildLineKey(product.id, portion, normalizedCustomizations)

    const existing = items.value.find(
      (i: CartItem) => getLineId(i) === lineId
    )

    if (existing) {
      existing.quantity++
    } else {
      items.value.push({
        lineId,
        productId: product.id,
        name: product.name,
        image: product.image,
        portion,
        quantity: 1,
        unitPrice,
        customizations: normalizedCustomizations,
        allergens: product.allergens,
        nutrition: product.nutrition,
      })
    }
  }

  function removeLine(lineId: string) {
    items.value = items.value.filter((i: CartItem) => getLineId(i) !== lineId)
  }

  function removeItem(productId: string) {
    items.value = items.value.filter((i: CartItem) => i.productId !== productId)
  }

  function updateLineQuantity(lineId: string, qty: number) {
    const item = items.value.find((i: CartItem) => getLineId(i) === lineId)
    if (item) {
      if (qty <= 0) {
        removeLine(lineId)
      } else {
        item.quantity = qty
      }
    }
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
    const normalizedCode = code.trim().toUpperCase()
    if (!normalizedCode) {
      throw new Error('Discount code cannot be empty')
    }

    const hasExisting = discounts.value.some((d: Discount) => d.code === normalizedCode)
    if (hasExisting) {
      throw new Error('Discount code already applied')
    }

    const discountMap: Record<string, { type: Discount['type']; label: string; rate: number }> = {
      'STUDENT10': { type: 'promo', label: 'Student Discount 10%', rate: 0.10 },
      'LUNCH20': { type: 'promo', label: 'Lunch Special 20%', rate: 0.20 },
    }
    const entry = discountMap[normalizedCode]
    if (!entry) {
      throw new Error('Invalid discount code')
    }
    if (!Number.isFinite(subtotal.value) || subtotal.value <= 0) {
      throw new Error('Cannot apply discount to empty or invalid cart')
    }
    const amount = roundCurrency(subtotal.value * entry.rate)
    discounts.value.push({
      type: entry.type,
      label: entry.label,
      amount,
      code: normalizedCode,
    })
  }

  function roundCurrency(value: number): number {
    return Math.round(value * 100) / 100
  }

  function removeDiscount(index: number) {
    discounts.value.splice(index, 1)
  }

  const pricingTotals = computed(() => {
    const subtotal = items.value.reduce((sum: number, item: CartItem) => sum + item.unitPrice * item.quantity, 0)
    const discountTotal = discounts.value.reduce((sum: number, d: Discount) => sum + d.amount, 0)
    const total = Math.max(0, subtotal - discountTotal)
    const tax = Math.round(subtotal * taxRate)

    return {
      subtotal,
      discountTotal,
      tax,
      total,
      totalWithTax: total + tax,
    }
  })

  const nutritionTotals = computed(() => {
    return items.value.reduce(
      (totals, item: CartItem) => {
        totals.calories += item.nutrition.calories * item.quantity
        totals.protein += item.nutrition.protein * item.quantity
        totals.carbs += item.nutrition.carbs * item.quantity
        totals.fat += item.nutrition.fat * item.quantity
        return totals
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    )
  })

  const subtotal = computed(() => pricingTotals.value.subtotal)
  const totalCalories = computed(() => nutritionTotals.value.calories)
  const totalProtein = computed(() => nutritionTotals.value.protein)
  const totalCarbs = computed(() => nutritionTotals.value.carbs)
  const totalFat = computed(() => nutritionTotals.value.fat)
  const total = computed(() => pricingTotals.value.total)
  const tax = computed(() => pricingTotals.value.tax)
  const totalWithTax = computed(() => pricingTotals.value.totalWithTax)

  const itemCount = computed(() => {
    return items.value.reduce((sum: number, item: CartItem) => sum + item.quantity, 0)
  })

  const isCartEmpty = computed(() => {
    return items.value.length === 0
  })

  const exceedsDailyCalorieLimit = (limit = 2000) => {
    return totalCalories.value > limit
  }

  function toCheckoutCart(): Cart {
    const pricing = pricingTotals.value
    const nutrition = nutritionTotals.value

    return {
      items: items.value.map((item) => ({
        ...item,
        name: { ...item.name },
        customizations: [...item.customizations],
        allergens: [...item.allergens],
        nutrition: { ...item.nutrition },
      })),
      subtotal: pricing.subtotal,
      discounts: discounts.value.map((discount) => ({ ...discount })),
      tax: pricing.tax,
      total: pricing.totalWithTax,
      totalCalories: nutrition.calories,
      totalProtein: nutrition.protein,
      totalCarbs: nutrition.carbs,
      totalFat: nutrition.fat,
    }
  }

  return {
    items,
    discounts,
    addItem,
    removeLine,
    removeItem,
    updateLineQuantity,
    updateQuantity,
    clearCart,
    applyDiscount,
    removeDiscount,
    getLineId,
    subtotal,
    totalCalories,
    totalProtein,
    totalCarbs,
    totalFat,
    total,
    tax,
    totalWithTax,
    itemCount,
    isCartEmpty,
    exceedsDailyCalorieLimit,
    toCheckoutCart,
  }
})
