<template>
  <div class="menu-page" @click="kioskStore.heartbeat()">
    <div class="menu-search no-print">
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
        <el-button type="primary" size="large" round>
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
const activeCategory = ref('')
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
}
.menu-search {
  padding: 12px 16px 0;
  flex-shrink: 0;
}
.menu-loading {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
  padding: 16px;
}
@media (min-width: 1200px) {
  .menu-loading {
    grid-template-columns: repeat(3, 1fr);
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
}
.menu-error p {
  font-size: 1.2rem;
  color: #4a5568;
  margin: 0;
}
.cart-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 24px;
  background: #fff;
  border-top: 1px solid #e2e8f0;
  flex-shrink: 0;
  gap: 16px;
}
.cart-bar-info {
  display: flex;
  align-items: center;
  gap: 20px;
}
.cart-bar-count {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1rem;
  font-weight: 600;
  color: #4a5568;
}
.cart-bar-total {
  display: flex;
  flex-direction: column;
}
.cart-bar-label {
  font-size: 0.75rem;
  color: #a0aec0;
}
.cart-bar-amount {
  font-size: 1.3rem;
  font-weight: 800;
  color: #1a365d;
}
.cart-bar-action {
  text-decoration: none;
}
</style>
