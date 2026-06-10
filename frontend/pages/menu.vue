<template>
  <div class="menu-screen kiosk-hardware-shell" @click="kioskStore.heartbeat()">
    <a class="skip-link" href="#menu-products" @click.prevent="focusProductsSection">
      {{ t('accessibility.skipToProducts') }}
    </a>

    <KioskHeader
      :title="t('menu.title')"
    />

    <!-- Toolbar: Search + Categories -->
    <section class="menu-screen__toolbar">
      <div class="menu-screen__search">
        <KioskInput
          v-model="searchQuery"
          :placeholder="t('menu.search.placeholder')"
          prefix-icon="search"
          clearable
        />
      </div>

      <!-- Category Pills (horizontal scroll) -->
      <nav 
        ref="categoriesNavRef"
        class="menu-screen__categories kiosk-pill-track kiosk-no-scrollbar" 
        :aria-label="t('menu.categories.all')"
        role="tablist"
      >
        <button
          v-for="cat in categoryList"
          :id="getCategoryTabId(cat)"
          :key="cat"
          type="button"
          class="menu-screen__category kiosk-pill"
          :class="{ 'is-active': cat === activeCategory }"
          role="tab"
          :aria-controls="'menu-products'"
          :aria-selected="cat === activeCategory"
          :tabindex="cat === activeCategory ? 0 : -1"
          @click="onCategoryChange(cat)"
          @keydown="onCategoryKeydown($event, cat)"
        >
          <KioskIcon
            :name="getCatPresentation(cat).icon"
            size="sm"
            color="currentColor"
            :filled="cat === activeCategory || Boolean(getCatPresentation(cat).filled)"
          />
          <span>{{ getCatLabel(cat) }}</span>
        </button>
      </nav>
    </section>

    <ProductCatalogStatusBanner
      v-if="showCatalogStatus"
      class="menu-screen__catalog-status"
      :status="catalogStatus"
      :loading="isLoadingCatalog"
      @refresh="loadProducts"
    />

    <!-- Product Grid (55% height) -->
    <section 
      id="menu-products"
      ref="productsSectionRef" 
      class="menu-screen__products" 
      :aria-labelledby="activeCategoryTabId"
      aria-describedby="menu-products-status"
      :aria-busy="isLoadingCatalog"
      role="tabpanel"
      tabindex="-1"
    >
      <p
        id="menu-products-status"
        class="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {{ productGridStatus }}
      </p>

      <!-- Skeleton Loading -->
      <div
        v-if="isLoadingCatalog && productStore.products.length === 0 && !error"
        class="menu-screen__grid stagger-scale"
        role="status"
        :aria-label="t('common.loading')"
      >
        <div v-for="i in 6" :key="i" class="menu-screen__skeleton kiosk-card">
          <div class="menu-screen__skeleton-image kiosk-shimmer" />
          <div class="menu-screen__skeleton-line menu-screen__skeleton-line--wide kiosk-shimmer" />
          <div class="menu-screen__skeleton-line kiosk-shimmer" />
          <div class="menu-screen__skeleton-button kiosk-shimmer" />
        </div>
      </div>

      <!-- Error State -->
      <div v-else-if="error" class="menu-screen__empty kiosk-card">
        <KioskIcon name="warning" size="xl" tone="danger" :filled="true" />
        <h2>{{ t('common.error') }}</h2>
        <KioskButton variant="primary" size="large" icon="refresh" @click="loadProducts">
          {{ t('common.retry') }}
        </KioskButton>
      </div>

      <!-- Product Grid -->
      <template v-else>
        <div v-if="filteredProducts.length" class="menu-screen__grid stagger-scale">
          <MenuProductCard
            v-for="(product, index) in filteredProducts"
            :key="product.id"
            :product="product"
            :featured="index === 0 && activeCategory === 'all' && !searchQuery"
            @add-to-cart="onAddToCart"
            @customize="onCustomizeProduct"
          />
        </div>

        <!-- Empty State -->
        <div v-else class="menu-screen__empty kiosk-card">
          <KioskIcon name="search_off" size="xl" tone="steel" />
          <h2>{{ t('menu.search.noResults') }}</h2>
          <p>{{ t('menu.search.tryDifferent') }}</p>
        </div>
      </template>
    </section>

    <KioskCartBar menu-route="/menu" checkout-route="/checkout" />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import type { Product } from 'shared/types/index'
import { CATEGORY_PRESENTATION, CATEGORY_TRANSLATION_KEYS } from '~/constants/kioskPresentation'
import { useCartAnimation } from '~/composables/useCartAnimation'
import { useKioskAudio } from '~/composables/useKioskAudio'
import { useKioskToast } from '~/composables/useKioskToast'
import { useCartStore } from '~/stores/cart.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useProductStore } from '~/stores/product.store'
import { 
  buildMenuCategoryList, 
  isCustomMenuCategory, 
  matchesMenuCategory, 
  type MenuCategoryKey 
} from '~/utils/menuCategories'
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

const activeCategory = ref<MenuCategoryKey>('all')
const error = ref(false)
const isLoadingCatalog = ref(false)
const searchQuery = ref('')
const categoriesNavRef = ref<HTMLElement | null>(null)
const productsSectionRef = ref<HTMLElement | null>(null)

const categoryList = computed(() => buildMenuCategoryList(productStore.categories, productStore.products))
const catalogStatus = computed(() => productStore.catalogStatus)
const showCatalogStatus = computed(() => {
  return productStore.products.length > 0 || catalogStatus.value.isFallback
})
const activeCategoryTabId = computed(() => getCategoryTabId(activeCategory.value))
const activeCategoryLabel = computed(() => getCatLabel(activeCategory.value))

const visibleProducts = computed(() => {
  if (!isCustomMenuCategory(activeCategory.value)) {
    return productStore.filteredProducts
  }
  return productStore.filteredProducts.filter((product) => matchesMenuCategory(product, activeCategory.value))
})

const filteredProducts = computed(() => {
  const query = searchQuery.value.toLowerCase().trim()
  if (!query) return visibleProducts.value
  return visibleProducts.value.filter((product) => {
    const name = productName(product).toLowerCase()
    const description = (product.description[locale.value] || product.description.en).toLowerCase()
    return name.includes(query) || description.includes(query)
  })
})
const productGridStatus = computed(() => {
  if (isLoadingCatalog.value) {
    return t('menu.results.loading')
  }

  const count = filteredProducts.value.length
  const query = searchQuery.value.trim()

  if (query) {
    return t('menu.results.searchSummary', {
      count,
      query,
      category: activeCategoryLabel.value,
    })
  }

  return t('menu.results.summary', {
    count,
    category: activeCategoryLabel.value,
  })
})

function getCategoryTabId(category: string) {
  return `menu-category-${category.replace(/[^a-zA-Z0-9_-]/g, '-')}`
}

function getCatPresentation(category: string) {
  return CATEGORY_PRESENTATION[category] || CATEGORY_PRESENTATION.all
}

function getCatLabel(category: string): string {
  return t(CATEGORY_TRANSLATION_KEYS[category] || 'menu.categories.all')
}

function productName(product: Product) {
  return product.name[locale.value] || product.name.en
}

function onCategoryChange(category: MenuCategoryKey) {
  activeCategory.value = category

  if (category === 'all' || isCustomMenuCategory(category)) {
    productStore.setFilter('category', undefined)
    return
  }

  productStore.setFilter('category', category as any)
}

function onCategoryKeydown(event: KeyboardEvent, category: MenuCategoryKey) {
  const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End']
  if (!keys.includes(event.key)) return

  event.preventDefault()

  const categories = categoryList.value
  const currentIndex = Math.max(0, categories.indexOf(category))
  const lastIndex = categories.length - 1

  if (event.key === 'Home') {
    selectCategoryAt(0)
    return
  }

  if (event.key === 'End') {
    selectCategoryAt(lastIndex)
    return
  }

  const delta = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1
  selectCategoryAt((currentIndex + delta + categories.length) % categories.length)
}

function selectCategoryAt(index: number) {
  const category = categoryList.value[index]
  if (!category) return

  onCategoryChange(category)
  void focusActiveCategory()
}

async function focusActiveCategory() {
  await nextTick()
  const activeButton = categoriesNavRef.value?.querySelector<HTMLButtonElement>('.menu-screen__category.is-active')
  activeButton?.focus({ preventScroll: true })
  activeButton?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

async function focusProductsSection() {
  await nextTick()
  productsSectionRef.value?.focus({ preventScroll: true })
  productsSectionRef.value?.scrollIntoView({ block: 'start', inline: 'nearest' })
}

async function addProduct(product: Product) {
  try {
    cartStore.addItem(product, 'regular')
    toast.showSuccess(t('menu.addedToast', { name: productName(product) }), formatCurrency(product.price))
    await audio.playAddToCart()
    if (import.meta.client && 'vibrate' in navigator) {
      navigator.vibrate(35)
    }
    await cartAnimation.bounceCart()
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    toast.showError(t('common.error') + ': ' + message)
  }
}

function onAddToCart(product: Product) {
  addProduct(product)
}

function onCustomizeProduct(product: Product) {
  router.push(`/product/${product.id}`)
}

async function loadProducts() {
  if (isLoadingCatalog.value) return

  error.value = false
  isLoadingCatalog.value = true

  try {
    await productStore.fetchProducts()
    if (productStore.products.length === 0) {
      error.value = true
    }
  } catch {
    error.value = true
  } finally {
    isLoadingCatalog.value = false
  }
}

onMounted(() => {
  audio.initOnInteraction()
  loadProducts()
  if (!kioskStore.sessionTimer) {
    kioskStore.startSessionTimer()
  }
})
</script>

<style scoped>
.menu-screen {
  height: 100dvh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: #fbf7f0;
}

/* Toolbar */
.menu-screen__toolbar {
  position: sticky;
  top: 0;
  z-index: 12;
  display: grid;
  grid-template-columns: minmax(280px, 0.38fr) minmax(0, 1fr);
  gap: 14px;
  margin: 18px 28px 22px;
  padding: 12px 2px;
  background: rgba(247, 241, 231, 0.92);
  backdrop-filter: blur(16px);
  flex-shrink: 0;
}

.menu-screen__search {
  min-width: 0;
}

.menu-screen__categories {
  display: flex;
  align-items: center;
  gap: 10px;
  overflow-x: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.menu-screen__categories::-webkit-scrollbar {
  display: none;
}

.menu-screen__category {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  border: 1px solid rgba(92, 109, 112, 0.16);
  border-radius: 999px;
  background: transparent;
  color: var(--kiosk-slate);
  font-weight: 800;
  font-size: 0.9rem;
  white-space: nowrap;
  cursor: pointer;
  transition: all 0.2s var(--ease-spring);
  min-height: 56px;
}

.menu-screen__category:hover {
  background: rgba(92, 109, 112, 0.06);
}

.menu-screen__category.is-active {
  background: var(--kiosk-ember);
  color: var(--kiosk-text);
  border-color: var(--kiosk-ember);
  box-shadow: 0 4px 12px rgba(255, 140, 66, 0.3);
}

.menu-screen__catalog-status {
  margin: -8px 28px 18px;
  flex-shrink: 0;
}

/* Product Grid */
.menu-screen__products {
  flex: 1;
  overflow-y: auto;
  padding: 0 28px 180px;
  scroll-margin-top: 140px;
}

.menu-screen__products:focus-visible {
  outline: 3px solid var(--kiosk-ember);
  outline-offset: -3px;
}

.menu-screen__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

/* Skeleton Loading */
.menu-screen__skeleton {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 18px;
  border-radius: 16px;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.menu-screen__skeleton-image {
  aspect-ratio: 16 / 10;
  border-radius: 8px;
}

.menu-screen__skeleton-line {
  height: 22px;
  width: 56%;
  border-radius: 999px;
}

.menu-screen__skeleton-line--wide {
  width: 82%;
}

.menu-screen__skeleton-button {
  height: 64px;
  width: 44%;
  margin-top: auto;
  border-radius: 999px;
}

/* Empty State */
.menu-screen__empty {
  display: flex;
  min-height: 420px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding: 32px;
  text-align: center;
  border-radius: 16px;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.menu-screen__empty h2,
.menu-screen__empty p {
  margin: 0;
}

.menu-screen__empty h2 {
  color: var(--kiosk-text);
  font-size: 1.6rem;
  font-weight: 1000;
}

.menu-screen__empty p {
  color: var(--kiosk-text-muted);
  font-weight: 800;
}

/* Responsive */
@media (orientation: landscape) and (min-width: 1180px) {
  .menu-screen__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .menu-screen__toolbar {
    margin: 18px 28px 26px;
  }
}

@media (orientation: landscape) and (min-width: 1600px) {
  .menu-screen__grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

</style>

<style>
html.layout-stack .menu-screen__toolbar {
  grid-template-columns: 1fr;
  margin: 14px 14px 18px;
}

html.layout-stack .menu-screen__catalog-status {
  margin: -4px 14px 16px;
}

html.layout-stack .menu-screen__products {
  padding-inline: calc(var(--kiosk-safe-left) + 14px) calc(var(--kiosk-safe-right) + 14px);
}

html.layout-stack .menu-screen__grid,
html.orientation-portrait .menu-screen__grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

html.viewport-phone .menu-screen__grid,
html.viewport-compact .menu-screen__grid {
  grid-template-columns: 1fr;
}
</style>
