import type { H3Event } from 'h3'
import type { Cart, CartItem, Order } from 'shared/types'
import { getAndinoProducts, getAndinoPrototypeUser, isAndinoPrototypeUser } from '../../utils/andino'
import { applyFaceRecordBalanceDelta } from '../../utils/faceDb'
import { createStoredOrder } from '../../utils/orderData'

function isValidCart(cart?: Cart): cart is Cart {
  if (!cart) {
    return false
  }

  return Array.isArray(cart.items)
    && cart.items.length > 0
    && Number.isFinite(cart.total)
    && cart.total > 0
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100
}

async function normalizeCart(event: H3Event, cart: Cart): Promise<Cart> {
  const products = await getAndinoProducts(event)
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

    items.push({
      productId: product.id,
      name: product.name,
      image: product.image,
      portion: rawItem.portion,
      quantity,
      unitPrice: roundCurrency(product.price + portionSize.priceModifier),
      customizations: Array.isArray(rawItem.customizations)
        ? rawItem.customizations.filter((value): value is string => typeof value === 'string')
        : [],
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

export default defineEventHandler(async (event) => {
  const body = await readBody<{ userId?: string; cart?: Cart }>(event)
  if (!body.userId || !isValidCart(body.cart)) {
    throw createError({ statusCode: 400, statusMessage: 'userId and a valid cart are required' })
  }

  const normalizedCart = await normalizeCart(event, body.cart)

  if (isAndinoPrototypeUser(event, body.userId)) {
    const user = await getAndinoPrototypeUser(event)
    if (user.balance < normalizedCart.total) {
      throw createError({ statusCode: 409, statusMessage: 'Insufficient balance' })
    }

    const order = await createStoredOrder(body.userId, normalizedCart)
    return order satisfies Order
  }

  await applyFaceRecordBalanceDelta(body.userId, -normalizedCart.total)

  try {
    const order = await createStoredOrder(body.userId, normalizedCart)
    return order satisfies Order
  } catch (error) {
    try {
      await applyFaceRecordBalanceDelta(body.userId, normalizedCart.total)
    } catch (rollbackError) {
      console.error('Failed to rollback face balance after order creation error', rollbackError)
    }

    throw error
  }
})
