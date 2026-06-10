import assert from 'node:assert/strict'
import test from 'node:test'
import { createPinia, setActivePinia } from 'pinia'
import './helpers/registerSharedAlias.mjs'

const { useCartStore } = await import('../stores/cart.store.ts?cartStoreTests')

function makeProduct() {
  return {
    id: 'meal-1',
    name: { en: 'Build Your Bowl' },
    description: { en: 'Rice bowl with toppings' },
    price: 10,
    category: 'hot-meals',
    image: '/images/placeholder-product.svg',
    stock: 5,
    portionSizes: [
      { key: 'regular', label: { en: 'Regular' }, priceModifier: 0 },
      { key: 'large', label: { en: 'Large' }, priceModifier: 2 },
    ],
    allergens: ['soy'],
    dietary: ['vegetarian'],
    nutrition: { calories: 300, protein: 12, carbs: 45, fat: 8, sodium: 500, sugar: 4 },
    isMealOfTheDay: false,
    isCombo: false,
    preparationTimeMinutes: 5,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

test('cart keeps customized lines separate and snapshots derived checkout totals', () => {
  setActivePinia(createPinia())
  const cart = useCartStore()
  const product = makeProduct()

  cart.addItem(product, 'regular', [' avocado ', 'salsa'])
  cart.addItem(product, 'regular', ['salsa', 'avocado'])
  cart.addItem(product, 'large', ['salsa'])
  cart.applyDiscount(' student10 ')

  assert.equal(cart.items.length, 2)
  assert.equal(cart.itemCount, 3)
  assert.equal(cart.items[0].quantity, 2)
  assert.deepEqual(cart.items[0].customizations, ['avocado', 'salsa'])
  assert.equal(cart.items[0].lineId, cart.getLineId(cart.items[0]))
  assert.notEqual(cart.getLineId(cart.items[0]), cart.getLineId(cart.items[1]))

  assert.equal(cart.subtotal, 32)
  assert.equal(cart.total, 28.8)
  assert.equal(cart.tax, 5)
  assert.equal(cart.totalWithTax, 33.8)
  assert.equal(cart.totalCalories, 900)
  assert.equal(cart.totalProtein, 36)
  assert.equal(cart.totalCarbs, 135)
  assert.equal(cart.totalFat, 24)

  const checkoutCart = cart.toCheckoutCart()
  assert.equal(checkoutCart.subtotal, 32)
  assert.equal(checkoutCart.discounts[0].amount, 3.2)
  assert.equal(checkoutCart.tax, 5)
  assert.equal(checkoutCart.total, 33.8)
  assert.equal(checkoutCart.totalCalories, 900)

  checkoutCart.items[0].customizations.push('mutated outside store')
  assert.deepEqual(cart.items[0].customizations, ['avocado', 'salsa'])
})
