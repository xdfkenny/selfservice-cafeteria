import type { H3Event } from 'h3'
import type { Cart, CartItem } from 'shared/types'
import { mockProducts } from '../../composables/services/useProductService'
import { getAndinoProducts } from './andino'

export function isValidCart(cart?: Cart): cart is Cart {
  if (!cart) {
    return false
  }

  return Array.isArray(cart.items)
    && cart.items.length > 0
    && Number.isFinite(cart.total)
    && cart.total > 0
}

export function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100
}

function normalizeCustomizations(customizations: unknown): string[] {
  if (!Array.isArray(customizations)) return []
  return customizations
    .filter((value): value is string => typeof value === 'string')
    .map((value) => value.trim())
    .filter(Boolean)
    .sort((left, right) => left.localeCompare(right))
}

function buildCartLineId(productId: string, portion: CartItem['portion'], customizations: string[]): string {
  return JSON.stringify([productId, portion, customizations])
}

export async function normalizeCart(event: H3Event, cart: Cart): Promise<Cart> {
  const config = useRuntimeConfig(event) as { public?: { productServiceMode?: unknown } }
  const products = String(config.public?.productServiceMode || '') === 'local'
    ? mockProducts
    : await getAndinoProducts(event)
  const productsById = new Map(products.map((product) => [product.id, product]))
  const items: CartItem[] = []

  for (const rawItem of cart.items) {
    const product = productsById.get(rawItem.productId)
    if (!product) {
      throw createError({ statusCode: 400, statusMessage: `Product not available: ${rawItem.productId}` })
    }

    const quantity = Math.floor(rawItem.quantity)
    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw createError({ statusCode: 400, statusMessage: `Invalid quantity for product: ${rawItem.productId}` })
    }

    const portionSize = product.portionSizes.find((portion) => portion.key === rawItem.portion)
    if (!portionSize) {
      throw createError({ statusCode: 400, statusMessage: `Invalid portion for product: ${rawItem.productId}` })
    }

    const customizations = normalizeCustomizations(rawItem.customizations)

    items.push({
      lineId: buildCartLineId(product.id, rawItem.portion, customizations),
      productId: product.id,
      name: product.name,
      image: product.image,
      portion: rawItem.portion,
      quantity,
      unitPrice: roundCurrency(product.price + portionSize.priceModifier),
      customizations,
      allergens: product.allergens,
      nutrition: product.nutrition,
    })
  }

  const subtotal = roundCurrency(items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0))
  const tax = Math.round(subtotal * 0.16)

  return {
    items,
    subtotal,
    discounts: [],
    tax,
    total: roundCurrency(subtotal + tax),
    totalCalories: items.reduce((sum, item) => sum + item.nutrition.calories * item.quantity, 0),
    totalProtein: items.reduce((sum, item) => sum + item.nutrition.protein * item.quantity, 0),
    totalCarbs: items.reduce((sum, item) => sum + item.nutrition.carbs * item.quantity, 0),
    totalFat: items.reduce((sum, item) => sum + item.nutrition.fat * item.quantity, 0),
  }
}
