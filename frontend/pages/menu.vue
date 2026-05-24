<template>
  <div class="menu-page" @click="kioskStore.heartbeat()">
    <section class="menu-control-panel no-print">
      <div class="menu-control-heading">
        <div>
          <h1 class="kiosk-title">{{ t('menu.title') }}</h1>
          <p class="kiosk-subtitle">{{ t('menu.search.placeholder') }}</p>
        </div>
        <span class="kiosk-chip kiosk-chip--success">
          {{ t('cart.itemCount', { count: productStore.filteredProducts.length }) }}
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
    </section>

    <div class="menu-loading" v-if="productStore.products.length === 0 && !error">
      <SkeletonCard v-for="i in 6" :key="i" />
    </div>

    <div v-else-if="error" class="menu-error">
      <p>{{ t('common.error') }}</p>
      <el-button size="large" @click="loadProducts">{{ t('common.retry') }}</el-button>
    </div>

    <ProductGrid
      v-else
      :products="productStore.filteredProducts"
      @add-to-cart="onAddToCart"
      @quick-add="onQuickAdd"
    />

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
import { ref, computed, onMounted } from 'vue'
import { ShoppingCart } from '@element-plus/icons-vue'
import { useProductStore } from '~/stores/product.store'
import { useCartStore } from '~/stores/cart.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useCartAnimation } from '~/composables/useCartAnimation'
import { useKioskAudio } from '~/composables/useKioskAudio'
import { useKioskToast } from '~/composables/useKioskToast'
import type { Product } from 'shared/types/index'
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

function onSearchChange(val: string | number) {
  const q = String(val)
  productStore.search(q)
}

function onCategoryChange(cat: string) {
  activeCategory.value = cat
  if (cat === 'all') {
    productStore.clearFilters()
  } else {
    productStore.setFilter('category', cat as any)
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

.menu-search {
  flex-shrink: 0;
}

.menu-loading {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 16px;
  padding-bottom: 118px;
}

@media (min-width: 1200px) {
  .menu-loading {
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  }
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

@media (max-width: 680px) {
  .menu-control-heading,
  .cart-bar,
  .cart-bar-info {
    align-items: stretch;
    flex-direction: column;
  }

  .cart-bar-action :deep(.el-button) {
    width: 100%;
  }
}
</style>
