<template>
  <div class="menu-page" @click="kioskStore.heartbeat()">
    <section class="menu-hero no-print">
      <div class="menu-hero__copy">
        <span class="kiosk-chip kiosk-chip--primary">{{ t('nav.menu') }}</span>
        <h1 class="menu-hero__title">{{ t('menu.title') }}</h1>
        <p class="menu-hero__text">
          {{ cartStore.isCartEmpty ? t('menu.search.placeholder') : t('cart.checkout') }}
        </p>
      </div>

      <div class="menu-hero__stats">
        <div class="menu-stat">
          <span class="menu-stat__label">{{ t('menu.popular') }}</span>
          <strong class="menu-stat__value">{{ productStore.filteredProducts.length }}</strong>
        </div>
        <div class="menu-stat menu-stat--accent">
          <span class="menu-stat__label">{{ t('cart.itemCount', { count: cartStore.itemCount }) }}</span>
          <strong class="menu-stat__value">{{ formatCurrency(cartStore.total) }}</strong>
        </div>
      </div>
    </section>

    <section class="menu-toolbar no-print">
      <KioskInput
        v-model="searchText"
        :placeholder="t('menu.search.placeholder')"
        prefix-icon="search"
        clearable
        @update:model-value="onSearchChange"
      />

      <CategoryNav
        :categories="categoryList"
        :active="activeCategory"
        @change="onCategoryChange"
      />

      <div class="menu-filters">
        <span v-if="searchText" class="kiosk-chip">{{ searchText }}</span>
        <span v-if="activeCategory !== 'all'" class="kiosk-chip kiosk-chip--primary">{{ activeCategoryLabel }}</span>
        <span v-if="!cartStore.isCartEmpty" class="kiosk-chip kiosk-chip--success">
          {{ t('cart.itemCount', { count: cartStore.itemCount }) }}
        </span>
      </div>
    </section>

    <div v-if="productStore.products.length === 0 && !error" class="menu-loading">
      <SkeletonCard v-for="i in 6" :key="i" />
    </div>

    <div v-else-if="error" class="menu-error">
      <KioskIcon name="warning" size="xl" tone="danger" :filled="true" />
      <p>{{ t('common.error') }}</p>
      <KioskButton variant="primary" size="large" icon="refresh" @click="loadProducts">
        {{ t('common.retry') }}
      </KioskButton>
    </div>

    <div v-else class="menu-workspace kiosk-split-layout kiosk-split-layout--side-last">
      <section class="menu-browse kiosk-split-main">
        <article v-if="mealOfTheDay" class="menu-feature no-print">
          <div class="menu-feature__copy">
            <span class="kiosk-chip kiosk-chip--warning">{{ t('menu.mealOfTheDay') }}</span>
            <h2>{{ mealName(mealOfTheDay) }}</h2>
            <p>{{ mealDescription(mealOfTheDay) }}</p>
          </div>
          <div class="menu-feature__actions">
            <span class="menu-feature__price">{{ formatCurrency(mealOfTheDay.price) }}</span>
            <KioskButton variant="primary" size="large" icon="shopping_cart" @click="onAddToCart(mealOfTheDay)">
              {{ t('menu.addToCart') }}
            </KioskButton>
          </div>
        </article>

        <ProductGrid
          :products="productStore.filteredProducts"
          @add-to-cart="onAddToCart"
          @quick-add="onQuickAdd"
        />
      </section>

      <aside class="menu-rail kiosk-split-side no-print">
        <div class="menu-rail__panel kiosk-sticky-panel">
          <header class="menu-rail__header">
            <div>
              <span class="kiosk-chip kiosk-chip--primary">{{ t('cart.title') }}</span>
              <h2>{{ t('cart.title') }}</h2>
              <p>{{ cartStore.isCartEmpty ? t('cart.browseMenu') : t('cart.checkout') }}</p>
            </div>
            <div class="menu-rail__header-total">
              <span>{{ t('cart.total') }}</span>
              <strong>{{ formatCurrency(cartStore.total) }}</strong>
            </div>
          </header>

          <div v-if="cartStore.isCartEmpty" class="menu-rail__empty">
            <div class="menu-rail__empty-badge">
              <KioskIcon name="shopping_cart" size="xl" tone="steel" :filled="true" />
            </div>
            <h3>{{ t('cart.empty') }}</h3>
            <p>{{ t('cart.browseMenu') }}</p>
          </div>

          <template v-else>
            <div class="menu-rail__list kiosk-scroll-panel">
              <CartItem
                v-for="(item, index) in cartStore.items"
                :key="`${item.productId}-${index}`"
                :item="item"
                editable
                @update-quantity="(item: any, qty: number) => cartStore.updateQuantity(item.productId, qty)"
                @remove="(item: any) => cartStore.removeItem(item.productId)"
              />
            </div>

            <div class="menu-rail__totals">
              <div class="menu-rail__row">
                <span>{{ t('cart.subtotal') }}</span>
                <strong>{{ formatCurrency(cartStore.subtotal) }}</strong>
              </div>
              <div
                v-for="discount in cartStore.discounts"
                :key="discount.label"
                class="menu-rail__row menu-rail__row--discount"
              >
                <span>{{ discount.label }}</span>
                <strong>-{{ formatCurrency(discount.amount) }}</strong>
              </div>
              <div class="menu-rail__row menu-rail__row--final">
                <span>{{ t('cart.total') }}</span>
                <strong>{{ formatCurrency(cartStore.total) }}</strong>
              </div>
            </div>

            <div class="menu-rail__actions">
              <KioskButton variant="secondary" size="large" icon="person" block @click="router.push('/account')">
                {{ t('nav.account') }}
              </KioskButton>
              <KioskButton variant="primary" size="xlarge" icon="shopping_cart_checkout" block @click="router.push('/checkout')">
                {{ t('cart.checkout') }}
              </KioskButton>
            </div>
          </template>
        </div>
      </aside>
    </div>

    <footer v-if="!cartStore.isCartEmpty" class="menu-cart-bar no-print">
      <div>
        <span class="menu-cart-bar__label">{{ t('cart.itemCount', { count: cartStore.itemCount }) }}</span>
        <strong class="menu-cart-bar__amount">{{ formatCurrency(cartStore.total) }}</strong>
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
import { CATEGORY_TRANSLATION_KEYS } from '~/constants/kioskPresentation'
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

const categoryList = computed(() => ['all', ...productStore.categories])
const activeCategoryLabel = computed(() => t(CATEGORY_TRANSLATION_KEYS[activeCategory.value] || 'menu.categories.all'))
const mealOfTheDay = computed(() => productStore.mealOfTheDay)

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

function mealName(product: Product) {
  return product.name[locale.value] || product.name.en
}

function mealDescription(product: Product) {
  return product.description[locale.value] || product.description.en
}

async function addProduct(product: Product) {
  cartStore.addItem(product, 'regular')
  toast.showSuccess(t('menu.addedToast', { name: productName(product) }), formatCurrency(product.price))
  await audio.playAddToCart()
  await cartAnimation.bounceCart()
}

function onAddToCart(product: Product) {
  addProduct(product)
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
.menu-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 100%;
}

.menu-hero,
.menu-toolbar,
.menu-feature,
.menu-rail__panel,
.menu-error,
.menu-cart-bar {
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 28px;
  background: rgba(255, 251, 244, 0.95);
  box-shadow: var(--kiosk-shadow-soft);
}

.menu-hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
  padding: 22px;
}

.menu-hero__title {
  margin: 10px 0 0;
  font-family: var(--kiosk-display-font);
  font-size: clamp(2.2rem, 4vw, 3.8rem);
  line-height: 0.9;
  text-transform: uppercase;
}

.menu-hero__text {
  margin: 10px 0 0;
  color: var(--kiosk-text-muted);
  font-size: 0.96rem;
  font-weight: 700;
}

.menu-hero__stats {
  display: flex;
  gap: 12px;
}

.menu-stat {
  min-width: 148px;
  padding: 14px 16px;
  border-radius: 22px;
  background: rgba(243, 235, 224, 0.92);
}

.menu-stat--accent {
  background: rgba(20, 110, 104, 0.12);
}

.menu-stat__label,
.menu-stat__value {
  display: block;
}

.menu-stat__label {
  font-size: 0.74rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--kiosk-text-subtle);
}

.menu-stat__value {
  margin-top: 6px;
  font-family: var(--kiosk-display-font);
  font-size: 1.6rem;
  line-height: 0.92;
}

.menu-toolbar {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px;
}

.menu-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.menu-loading {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 18px;
}

.menu-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  min-height: 340px;
  padding: 24px;
  text-align: center;
}

.menu-error p {
  margin: 0;
  font-size: 1rem;
  font-weight: 800;
  color: var(--kiosk-text-muted);
}

.menu-workspace {
  --kiosk-side-width: 380px;
  flex: 1;
  align-items: start;
}

.menu-browse,
.menu-rail {
  min-height: 0;
}

.menu-feature {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
  padding: 20px;
  margin-bottom: 16px;
  background: linear-gradient(160deg, rgba(20, 110, 104, 0.96) 0%, rgba(16, 63, 60, 1) 100%);
  color: #fff9ef;
}

.menu-feature__copy h2 {
  margin: 12px 0 0;
  font-family: var(--kiosk-display-font);
  font-size: 2rem;
  line-height: 0.92;
  text-transform: uppercase;
}

.menu-feature__copy p {
  margin: 10px 0 0;
  max-width: 34rem;
  font-size: 0.94rem;
  font-weight: 700;
  line-height: 1.5;
}

.menu-feature__actions {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 12px;
}

.menu-feature__price {
  font-family: var(--kiosk-display-font);
  font-size: 2.2rem;
  line-height: 0.92;
}

.menu-rail__panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 18px;
}

.menu-rail__header {
  display: flex;
  justify-content: space-between;
  gap: 14px;
}

.menu-rail__header h2 {
  margin: 10px 0 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.7rem;
  line-height: 0.94;
  text-transform: uppercase;
}

.menu-rail__header p {
  margin: 6px 0 0;
  color: var(--kiosk-text-muted);
  font-size: 0.86rem;
  font-weight: 700;
}

.menu-rail__header-total {
  text-align: right;
}

.menu-rail__header-total span,
.menu-rail__header-total strong {
  display: block;
}

.menu-rail__header-total span {
  color: var(--kiosk-text-subtle);
  font-size: 0.72rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.menu-rail__header-total strong {
  margin-top: 6px;
  font-family: var(--kiosk-display-font);
  font-size: 1.8rem;
  line-height: 0.92;
  color: var(--kiosk-accent);
}

.menu-rail__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 24px 16px;
  text-align: center;
  border-radius: 24px;
  background: rgba(243, 235, 224, 0.78);
}

.menu-rail__empty-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 88px;
  height: 88px;
  border-radius: 26px;
  background: rgba(255, 255, 255, 0.76);
}

.menu-rail__empty h3,
.menu-rail__empty p {
  margin: 0;
}

.menu-rail__empty h3 {
  font-family: var(--kiosk-display-font);
  font-size: 1.6rem;
  line-height: 0.94;
  text-transform: uppercase;
}

.menu-rail__empty p {
  color: var(--kiosk-text-muted);
  font-weight: 700;
}

.menu-rail__list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: min(52vh, 720px);
}

.menu-rail__totals {
  padding: 16px;
  border-radius: 22px;
  background: rgba(243, 235, 224, 0.78);
}

.menu-rail__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: var(--kiosk-text-muted);
  font-size: 0.9rem;
  font-weight: 800;
}

.menu-rail__row + .menu-rail__row {
  margin-top: 10px;
}

.menu-rail__row strong {
  color: var(--kiosk-text);
}

.menu-rail__row--discount,
.menu-rail__row--discount strong {
  color: var(--kiosk-success);
}

.menu-rail__row--final {
  padding-top: 12px;
  border-top: 1px dashed rgba(209, 197, 180, 0.9);
  color: var(--kiosk-text);
}

.menu-rail__row--final strong {
  font-family: var(--kiosk-display-font);
  font-size: 1.7rem;
  line-height: 0.92;
  color: var(--kiosk-accent);
}

.menu-rail__actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.menu-cart-bar {
  position: sticky;
  bottom: 0;
  z-index: 15;
  display: none;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  margin-top: auto;
}

.menu-cart-bar__label,
.menu-cart-bar__amount {
  display: block;
}

.menu-cart-bar__label {
  color: var(--kiosk-text-muted);
  font-size: 0.76rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.menu-cart-bar__amount {
  margin-top: 4px;
  font-family: var(--kiosk-display-font);
  font-size: 1.7rem;
  line-height: 0.92;
  color: var(--kiosk-accent);
}

:global(html.layout-stack) .menu-loading,
:global(html.viewport-phone) .menu-loading,
:global(html.viewport-compact) .menu-loading {
  grid-template-columns: 1fr;
}

:global(html.layout-stack) .menu-hero,
:global(html.layout-stack) .menu-feature,
:global(html.layout-stack) .menu-rail__header,
:global(html.viewport-phone) .menu-hero,
:global(html.viewport-phone) .menu-feature,
:global(html.viewport-phone) .menu-rail__header,
:global(html.viewport-compact) .menu-hero,
:global(html.viewport-compact) .menu-feature,
:global(html.viewport-compact) .menu-rail__header {
  flex-direction: column;
  align-items: flex-start;
}

:global(html.layout-stack) .menu-hero__stats,
:global(html.layout-stack) .menu-feature__actions,
:global(html.viewport-phone) .menu-hero__stats,
:global(html.viewport-phone) .menu-feature__actions,
:global(html.viewport-compact) .menu-hero__stats,
:global(html.viewport-compact) .menu-feature__actions {
  width: 100%;
  align-items: stretch;
}

:global(html.layout-stack) .menu-rail,
:global(html.viewport-phone) .menu-rail,
:global(html.viewport-compact) .menu-rail {
  display: none;
}

:global(html.layout-stack) .menu-cart-bar,
:global(html.viewport-phone) .menu-cart-bar,
:global(html.viewport-compact) .menu-cart-bar {
  display: flex;
}
</style>
