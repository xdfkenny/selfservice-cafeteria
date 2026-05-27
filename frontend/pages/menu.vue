<template>
  <div class="mcd-menu" @click="kioskStore.heartbeat()">

    <div class="mcd-toolbar no-print">
      <div class="mcd-toolbar__search">
        <KioskInput
          v-model="searchText"
          :placeholder="t('menu.search.placeholder')"
          prefix-icon="search"
          clearable
          @update:model-value="onSearchChange"
        />
      </div>

      <button class="mcd-toolbar__cart-btn" @click="cartOpen = !cartOpen">
        <KioskIcon name="shopping_cart" size="md" tone="white" />
        <span v-if="!cartStore.isCartEmpty" class="mcd-toolbar__cart-badge">{{ cartStore.itemCount }}</span>
      </button>
    </div>

    <div class="mcd-body" :class="{ 'mcd-body--cart-open': cartOpen }">
      <div class="mcd-browse">
        <CategoryNav
          :categories="categoryList"
          :active="activeCategory"
          @change="onCategoryChange"
        />

        <div v-if="productStore.products.length === 0 && !error" class="mcd-loading">
          <SkeletonCard v-for="i in 6" :key="i" />
        </div>

        <div v-else-if="error" class="mcd-error">
          <KioskIcon name="warning" size="xl" tone="danger" :filled="true" />
          <p>{{ t('common.error') }}</p>
          <KioskButton variant="primary" size="large" icon="refresh" @click="loadProducts">
            {{ t('common.retry') }}
          </KioskButton>
        </div>

        <ProductGrid
          v-else
          :products="productStore.filteredProducts"
          @add-to-cart="onAddToCart"
          @quick-add="onQuickAdd"
        />
      </div>

      <transition name="mcd-cart-slide">
        <aside v-if="cartOpen" class="mcd-cart no-print">
          <div class="mcd-cart__header">
            <h2 class="mcd-cart__title">{{ t('cart.title') }}</h2>
            <button class="mcd-cart__close" @click="cartOpen = false">
              <KioskIcon name="close" size="sm" tone="steel" />
            </button>
          </div>

          <el-empty v-if="cartStore.isCartEmpty" :description="t('cart.empty')" :image-size="80" />

          <template v-else>
            <div class="mcd-cart__items">
              <CartItem
                v-for="(item, index) in cartStore.items"
                :key="`${item.productId}-${index}`"
                :item="item"
                editable
                stacked
                @update-quantity="(item: any, qty: number) => cartStore.updateQuantity(item.productId, qty)"
                @remove="(item: any) => cartStore.removeItem(item.productId)"
              />
            </div>

            <div class="mcd-cart__footer">
              <div class="mcd-cart__totals">
                <div class="mcd-cart__row">
                  <span>{{ t('cart.subtotal') }}</span>
                  <strong>{{ formatCurrency(cartStore.subtotal) }}</strong>
                </div>
                <div v-for="discount in cartStore.discounts" :key="discount.label" class="mcd-cart__row mcd-cart__row--discount">
                  <span>{{ discount.label }}</span>
                  <strong>-{{ formatCurrency(discount.amount) }}</strong>
                </div>
                <div class="mcd-cart__row mcd-cart__row--total">
                  <span>{{ t('cart.total') }}</span>
                  <strong>{{ formatCurrency(cartStore.total) }}</strong>
                </div>
              </div>

              <KioskButton variant="primary" size="xlarge" icon="shopping_cart_checkout" block @click="router.push('/checkout')">
                {{ t('cart.checkout') }}
              </KioskButton>
            </div>
          </template>
        </aside>
      </transition>
    </div>

    <footer v-if="!cartStore.isCartEmpty && !cartOpen" class="mcd-cart-bar no-print">
      <div class="mcd-cart-bar__info">
        <span class="mcd-cart-bar__count">{{ cartStore.itemCount }} {{ t('cart.itemCount', { count: cartStore.itemCount }) }}</span>
        <strong class="mcd-cart-bar__total">{{ formatCurrency(cartStore.total) }}</strong>
      </div>
      <KioskButton variant="primary" size="large" icon="shopping_cart_checkout" @click="router.push('/checkout')">
        {{ t('cart.checkout') }}
      </KioskButton>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { Product } from 'shared/types/index'
import { useCartAnimation } from '~/composables/useCartAnimation'
import { useKioskAudio } from '~/composables/useKioskAudio'
import { useKioskToast } from '~/composables/useKioskToast'
import { useCartStore } from '~/stores/cart.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useProductStore } from '~/stores/product.store'
import { formatCurrency } from '~/utils/formatCurrency'
import { useI18n, useRouter } from '#imports'

const router = useRouter()
const productStore = useProductStore()
const cartStore = useCartStore()
const kioskStore = useKioskStore()
const { t, locale } = useI18n()
const toast = useKioskToast()
const audio = useKioskAudio()
const cartAnimation = useCartAnimation()

const searchText = ref('')
const activeCategory = ref('all')
const error = ref(false)
const cartOpen = ref(false)

const categoryList = computed(() => ['all', ...productStore.categories])

function onSearchChange(value: string | number) {
  const nextValue = String(value)
  searchText.value = nextValue
  productStore.search(nextValue)
}

function onCategoryChange(category: string) {
  activeCategory.value = category

  if (category === 'all') {
    productStore.clearFilters()
    if (searchText.value) {
      productStore.search(searchText.value)
    }
    return
  }

  productStore.setFilter('category', category as any)
  if (searchText.value) {
    productStore.search(searchText.value)
  }
}

function productName(product: Product) {
  return product.name[locale.value] || product.name.en
}

async function addProduct(product: Product) {
  cartStore.addItem(product, 'regular')
  toast.showSuccess(t('menu.addedToast', { name: productName(product) }), formatCurrency(product.price))
  await audio.playAddToCart()
  await cartAnimation.bounceCart()
}

function onAddToCart(product: Product) {
  addProduct(product)
  cartOpen.value = true
}

function onQuickAdd(product: Product) {
  addProduct(product)
}

async function loadProducts() {
  error.value = false

  try {
    await productStore.fetchProducts()
    if (productStore.products.length === 0) {
      error.value = true
    }
  } catch {
    error.value = true
  }
}

onMounted(() => {
  audio.initOnInteraction()
  loadProducts()
})
</script>

<style scoped>
.mcd-menu {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background:
    linear-gradient(180deg, rgba(255, 250, 244, 0.9), rgba(244, 237, 225, 0.94));
}

.mcd-toolbar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 14px;
  padding: 18px 20px 12px;
  background: transparent;
  flex-shrink: 0;
}

.mcd-toolbar__search {
  width: min(100%, 460px);
  margin-left: auto;
}

.mcd-toolbar__search :deep(.kiosk-input) {
  background: rgba(255, 251, 244, 0.96);
  border-color: rgba(209, 197, 180, 0.92);
  color: var(--kiosk-text);
  border-radius: 999px;
  box-shadow: var(--kiosk-shadow-soft);
}

.mcd-toolbar__search :deep(.kiosk-input::placeholder) {
  color: var(--kiosk-text-subtle);
}

.mcd-toolbar__cart-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 999px;
  background: rgba(255, 251, 244, 0.96);
  color: var(--kiosk-text);
  box-shadow: var(--kiosk-shadow-soft);
  cursor: pointer;
  flex-shrink: 0;
}

.mcd-toolbar__cart-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 22px;
  padding: 0 5px;
  border-radius: 999px;
  background: #da291c;
  color: #fff;
  font-size: 0.7rem;
  font-weight: 900;
  line-height: 1;
}

.mcd-body {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 0;
}

.mcd-body--cart-open {
  gap: 20px;
}

.mcd-browse {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 0 20px 20px;
  min-height: 0;
  overflow-y: auto;
}

.mcd-body--cart-open .mcd-browse {
  padding-right: 0;
}

.mcd-loading {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 14px;
}

.mcd-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  min-height: 300px;
  padding: 24px;
  background: rgba(255, 251, 244, 0.94);
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 16px;
  color: var(--kiosk-text);
  box-shadow: var(--kiosk-shadow-soft);
}

.mcd-error p {
  margin: 0;
  font-size: 1rem;
  font-weight: 800;
}

.mcd-cart {
  width: 380px;
  height: 100%;
  max-height: 100%;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 0 20px 20px 0;
  min-height: 0;
  overflow: hidden;
  border-left: 1px solid rgba(209, 197, 180, 0.92);
}

.mcd-cart__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}

.mcd-cart__title {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.2rem;
  line-height: 1;
  text-transform: uppercase;
  color: var(--kiosk-text);
}

.mcd-cart__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 999px;
  background: rgba(255, 251, 244, 0.96);
  cursor: pointer;
}

.mcd-cart__items {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
  overflow-y: auto;
  min-height: 0;
}

.mcd-cart__footer {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex-shrink: 0;
  padding-top: 8px;
  background: linear-gradient(180deg, rgba(255, 251, 244, 0), rgba(255, 251, 244, 0.98) 28%);
}

.mcd-cart__items :deep(.cart-item) {
  background: rgba(255, 251, 244, 0.98);
  border-color: rgba(209, 197, 180, 0.92);
  color: var(--kiosk-text);
  flex-shrink: 0;
}

.mcd-cart__totals {
  padding: 14px;
  border-radius: 14px;
  border: 1px solid rgba(209, 197, 180, 0.92);
  background: rgba(255, 251, 244, 0.96);
  box-shadow: var(--kiosk-shadow-soft);
  flex-shrink: 0;
}

.mcd-cart__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  color: var(--kiosk-text-muted);
  font-size: 0.88rem;
  font-weight: 700;
}

.mcd-cart__row + .mcd-cart__row {
  margin-top: 8px;
}

.mcd-cart__row strong {
  color: var(--kiosk-text);
}

.mcd-cart__row--discount,
.mcd-cart__row--discount strong {
  color: #4caf50;
}

.mcd-cart__row--total {
  padding-top: 10px;
  border-top: 1px solid rgba(209, 197, 180, 0.92);
  font-size: 1rem;
}

.mcd-cart__row--total strong {
  font-family: var(--kiosk-display-font);
  font-size: 1.4rem;
  line-height: 1;
  color: #ffbc0d;
}

.mcd-cart-slide-enter-active,
.mcd-cart-slide-leave-active {
  transition: transform 0.2s ease, opacity 0.2s ease;
}

.mcd-cart-slide-enter-from,
.mcd-cart-slide-leave-to {
  transform: translateX(20px);
  opacity: 0;
}

.mcd-cart-bar {
  display: none;
  position: sticky;
  bottom: 0;
  z-index: 15;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 20px;
  background: rgba(255, 251, 244, 0.98);
  border-top: 1px solid rgba(209, 197, 180, 0.92);
  box-shadow: 0 -10px 28px rgba(24, 23, 19, 0.08);
  flex-shrink: 0;
}

.mcd-cart-bar__info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.mcd-cart-bar__count {
  font-size: 0.76rem;
  font-weight: 800;
  color: var(--kiosk-text-muted);
}

.mcd-cart-bar__total {
  font-family: var(--kiosk-display-font);
  font-size: 1.5rem;
  line-height: 1;
  color: #ffbc0d;
}

:global(html.layout-stack) .mcd-cart,
:global(html.viewport-phone) .mcd-cart,
:global(html.viewport-compact) .mcd-cart {
  position: fixed;
  right: 0;
  top: 0;
  bottom: 0;
  z-index: 900;
  width: min(92vw, 380px);
  padding: 20px;
  background: rgba(255, 251, 244, 0.99);
  box-shadow: -8px 0 40px rgba(0, 0, 0, 0.5);
}

:global(html.layout-stack) .mcd-cart-bar,
:global(html.viewport-phone) .mcd-cart-bar,
:global(html.viewport-compact) .mcd-cart-bar {
  display: flex;
}

:global(html.layout-stack) .mcd-body,
:global(html.viewport-phone) .mcd-body,
:global(html.viewport-compact) .mcd-body {
  flex-direction: column;
}

:global(html.layout-stack) .mcd-toolbar,
:global(html.viewport-phone) .mcd-toolbar,
:global(html.viewport-compact) .mcd-toolbar {
  flex-wrap: wrap;
}

:global(html.layout-stack) .mcd-toolbar__search,
:global(html.viewport-phone) .mcd-toolbar__search,
:global(html.viewport-compact) .mcd-toolbar__search {
  order: 1;
  width: 100%;
  flex-basis: 100%;
}
</style>
