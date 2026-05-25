<template>
  <div class="menu-page" @click="kioskStore.heartbeat()">
    <section class="menu-control-panel no-print">
      <div class="menu-control-heading">
        <div class="menu-heading-copy">
          <h1 class="kiosk-title">{{ t('menu.title') }}</h1>
          <p class="kiosk-subtitle">{{ cartStore.isCartEmpty ? t('menu.search.placeholder') : t('cart.checkout') }}</p>
        </div>
        <span class="kiosk-chip kiosk-chip--success">
          {{ productStore.filteredProducts.length }}
        </span>
      </div>

      <div class="menu-search">
        <KioskInput
          v-model="searchText"
          :placeholder="t('menu.search.placeholder')"
          prefix-icon="Search"
          clearable
          @update:model-value="onSearchChange"
        />
      </div>

      <CategoryNav
        :categories="categoryList"
        :active="activeCategory"
        @change="onCategoryChange"
      />

      <div class="menu-active-state">
        <span v-if="searchText" class="kiosk-chip">{{ searchText }}</span>
        <span v-if="activeCategory !== 'all'" class="kiosk-chip kiosk-chip--primary">{{ activeCategoryLabel }}</span>
        <span v-if="!cartStore.isCartEmpty" class="kiosk-chip kiosk-chip--success">
          {{ t('cart.itemCount', { count: cartStore.itemCount }) }}
        </span>
      </div>
    </section>

    <div class="menu-loading" v-if="productStore.products.length === 0 && !error">
      <SkeletonCard v-for="i in 6" :key="i" />
    </div>

    <div v-else-if="error" class="menu-error">
      <p>{{ t('common.error') }}</p>
      <el-button size="large" @click="loadProducts">{{ t('common.retry') }}</el-button>
    </div>

    <div v-else class="menu-workspace kiosk-split-layout kiosk-split-layout--side-last">
      <section class="menu-browse-lane kiosk-split-main">
        <ProductGrid
          :products="productStore.filteredProducts"
          @add-to-cart="onAddToCart"
          @quick-add="onQuickAdd"
        />
      </section>

      <aside class="menu-summary-lane kiosk-split-side no-print">
        <div class="menu-summary-card kiosk-sticky-panel">
          <div class="menu-summary-header">
            <div>
              <h2 class="menu-summary-title">{{ t('cart.title') }}</h2>
              <p class="menu-summary-subtitle">{{ t('cart.checkout') }}</p>
            </div>
            <span class="kiosk-chip kiosk-chip--primary">
              {{ t('cart.itemCount', { count: cartStore.itemCount }) }}
            </span>
          </div>

          <div v-if="cartStore.isCartEmpty" class="menu-summary-empty">
            <p>{{ t('cart.empty') }}</p>
          </div>

          <div v-else class="menu-summary-list">
            <div
              v-for="(item, index) in cartPreviewItems"
              :key="`${item.productId}-${index}`"
              class="menu-summary-item"
            >
              <div class="menu-summary-item__copy">
                <span class="menu-summary-item__name">{{ item.name[locale] || item.name.en }}</span>
                <span class="menu-summary-item__qty">x{{ item.quantity }}</span>
              </div>
              <span class="menu-summary-item__price">{{ formatCurrency(item.unitPrice * item.quantity) }}</span>
            </div>
          </div>

          <div class="menu-summary-total">
            <span>{{ t('cart.total') }}</span>
            <strong>{{ formatCurrency(cartStore.total) }}</strong>
          </div>

          <NuxtLink to="/checkout" class="menu-summary-action">
            <el-button type="primary" size="large" round :icon="ShoppingCart" :disabled="cartStore.isCartEmpty">
              {{ t('cart.checkout') }}
            </el-button>
          </NuxtLink>
        </div>
      </aside>
    </div>

    <footer class="cart-bar no-print" v-if="!cartStore.isCartEmpty">
      <div class="cart-bar-info">
        <div class="cart-bar-count" data-cart-icon>
          <el-icon :size="24"><ShoppingCart /></el-icon>
          <span>{{ t('cart.itemCount', { count: cartStore.itemCount }) }}</span>
        </div>
        <div class="cart-bar-total">
          <span class="cart-bar-label">{{ t('cart.total') }}</span>
          <span class="cart-bar-amount">{{ formatCurrency(cartStore.total) }}</span>
        </div>
      </div>
      <NuxtLink to="/checkout" class="cart-bar-action">
        <el-button type="primary" size="large" round :icon="ShoppingCart">
          {{ t('cart.checkout') }}
        </el-button>
      </NuxtLink>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ShoppingCart } from '@element-plus/icons-vue'
import { CATEGORY_LABELS } from 'shared/constants/index'
import type { Product } from 'shared/types/index'
import { useCartAnimation } from '~/composables/useCartAnimation'
import { useKioskAudio } from '~/composables/useKioskAudio'
import { useKioskToast } from '~/composables/useKioskToast'
import { useCartStore } from '~/stores/cart.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useProductStore } from '~/stores/product.store'
import { formatCurrency } from '~/utils/formatCurrency'
import { useI18n } from '#imports'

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
const activeCategoryLabel = computed(() => {
  if (activeCategory.value === 'all') return t('menu.categories.all')
  return CATEGORY_LABELS[activeCategory.value]?.[locale.value] || activeCategory.value
})
const cartPreviewItems = computed(() => cartStore.items.slice(0, 4))

function onSearchChange(val: string | number) {
  productStore.search(String(val))
}

function onCategoryChange(cat: string) {
  activeCategory.value = cat

  if (cat === 'all') {
    productStore.clearFilters()
    if (searchText.value) {
      productStore.search(searchText.value)
    }
    return
  }

  productStore.setFilter('category', cat as any)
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
  height: 100%;
  position: relative;
  gap: 14px;
}

.menu-control-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex-shrink: 0;
  padding: 16px;
  background: var(--kiosk-surface);
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: var(--kiosk-radius-lg);
  box-shadow: var(--kiosk-shadow-soft);
}

.menu-control-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.menu-heading-copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.menu-search {
  flex-shrink: 0;
}

.menu-active-state {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.menu-loading {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 16px;
  padding-bottom: 118px;
}

:global(html.viewport-tablet-portrait) .menu-loading {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

:global(html.viewport-phone) .menu-loading,
:global(html.viewport-compact) .menu-loading {
  grid-template-columns: 1fr;
}

.menu-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 80px 20px;
  text-align: center;
  background: var(--kiosk-surface);
  border: 1px solid var(--kiosk-border);
  border-radius: var(--kiosk-radius-md);
  box-shadow: var(--kiosk-shadow-soft);
}

.menu-error p {
  font-size: 1.2rem;
  color: var(--kiosk-text-muted);
  margin: 0;
}

.menu-workspace {
  --kiosk-side-width: 340px;
  flex: 1;
  min-height: 0;
  align-items: start;
}

.menu-browse-lane,
.menu-summary-lane {
  min-height: 0;
}

.menu-summary-card {
  position: sticky;
  top: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 18px;
  background: var(--kiosk-surface-strong);
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: var(--kiosk-radius-lg);
  box-shadow: var(--kiosk-shadow-soft);
}

.menu-summary-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.menu-summary-title {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 900;
  color: var(--kiosk-text);
}

.menu-summary-subtitle {
  margin: 4px 0 0;
  font-size: 0.86rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

.menu-summary-empty {
  padding: 16px;
  border: 1px dashed var(--kiosk-border);
  border-radius: 16px;
  background: var(--kiosk-surface-soft);
  text-align: center;
}

.menu-summary-empty p {
  margin: 0;
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

.menu-summary-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.menu-summary-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px;
  border: 1px solid rgba(216, 226, 238, 0.84);
  border-radius: 14px;
  background: var(--kiosk-surface-soft);
}

.menu-summary-item__copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.menu-summary-item__name {
  font-size: 0.9rem;
  font-weight: 800;
  color: var(--kiosk-text);
}

.menu-summary-item__qty {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

.menu-summary-item__price {
  font-size: 0.92rem;
  font-weight: 900;
  color: var(--kiosk-primary-strong);
}

.menu-summary-total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 8px;
  border-top: 1px dashed var(--kiosk-border);
  font-size: 0.95rem;
  font-weight: 800;
  color: var(--kiosk-text);
}

.menu-summary-total strong {
  font-size: 1.3rem;
  color: var(--kiosk-primary-strong);
}

.menu-summary-action {
  text-decoration: none;
}

.menu-summary-action :deep(.el-button) {
  width: 100%;
}

.cart-bar {
  position: sticky;
  bottom: 0;
  z-index: 15;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  margin-top: auto;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: 20px;
  flex-shrink: 0;
  gap: 16px;
  box-shadow: 0 18px 48px rgba(15, 23, 42, 0.16);
  backdrop-filter: blur(18px);
}

.cart-bar-info {
  display: flex;
  align-items: center;
  gap: 18px;
  min-width: 0;
}

.cart-bar-count {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1rem;
  font-weight: 800;
  color: var(--kiosk-text);
  white-space: nowrap;
}

.cart-bar-total {
  display: flex;
  flex-direction: column;
  min-width: 120px;
}

.cart-bar-label {
  font-size: 0.75rem;
  color: var(--kiosk-text-muted);
  font-weight: 700;
}

.cart-bar-amount {
  font-size: 1.45rem;
  font-weight: 900;
  color: var(--kiosk-primary-strong);
  line-height: 1.1;
}

.cart-bar-action {
  text-decoration: none;
  flex-shrink: 0;
}

:global(html.layout-stack) .menu-summary-lane {
  display: none;
}

:global(html.layout-wide) .cart-bar {
  display: none;
}

:global(html.layout-stack) .cart-bar {
  padding-bottom: calc(14px + var(--kiosk-safe-bottom));
}

:global(html.layout-stack) .menu-control-heading,
:global(html.layout-stack) .cart-bar,
:global(html.layout-stack) .cart-bar-info {
  align-items: stretch;
  flex-direction: column;
}

:global(html.layout-stack) .cart-bar-action :deep(.el-button) {
  width: 100%;
}

:global(html.viewport-compact) .menu-control-heading,
:global(html.viewport-compact) .cart-bar,
:global(html.viewport-compact) .cart-bar-info {
  align-items: stretch;
  flex-direction: column;
}
</style>
