<template>
  <div class="menu-screen kiosk-hardware-shell" @click="kioskStore.heartbeat()">
    <!-- Header -->
    <header class="menu-screen__header">
      <div class="menu-screen__brand">
        <NuxtImg
          src="/LOGO.png"
          alt="Logo"
          class="menu-screen__logo"
        />
        <div class="menu-screen__brand-text">
          <span class="menu-screen__eyebrow">{{ t('menu.title') }}</span>
          <h1>{{ t('idle.tapToStart') }}</h1>
        </div>
      </div>

      <div class="menu-screen__header-actions">
        <!-- Language Selector -->
        <ClientOnly>
          <el-dropdown trigger="click" @command="changeLanguage">
            <button
              type="button"
              class="menu-screen__icon-button kiosk-touch-target"
              :aria-label="t('account.language')"
            >
              <FlagIcon :country-code="activeLanguage.flag" :size="30" />
              <KioskIcon name="expand_more" size="sm" tone="steel" />
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  v-for="lang in SUPPORTED_LANGUAGES"
                  :key="lang.code"
                  :command="lang.code"
                >
                  <span class="flex items-center gap-2">
                    <FlagIcon :country-code="lang.flag" :size="20" />
                    <span>{{ lang.nativeName }}</span>
                  </span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <template #fallback>
            <div class="w-14 h-14" />
          </template>
        </ClientOnly>

        <!-- Cart Button -->
        <button
          type="button"
          class="menu-screen__cart-button kiosk-touch-target"
          :aria-label="t('cart.title')"
          @click="goToCheckout"
        >
          <KioskIcon name="shopping_cart" size="lg" color="currentColor" :filled="true" />
          <span v-if="!cartStore.isCartEmpty" class="menu-screen__cart-badge">
            {{ cartStore.itemCount }}
          </span>
        </button>
      </div>
    </header>

    <!-- Hero Section (25% height) -->
    <section class="menu-screen__hero" aria-label="Featured menu">
      <div class="menu-screen__hero-copy">
        <span class="menu-screen__hero-label">{{ t('menu.popular') }}</span>
        <h2>{{ featuredProductName }}</h2>
        <p>{{ featuredProductDescription }}</p>
        <div class="menu-screen__hero-actions">
          <KioskButton
            v-if="featuredProduct"
            variant="primary"
            size="xlarge"
            icon="add_shopping_cart"
            @click="onAddToCart(featuredProduct)"
          >
            {{ formatCurrency(featuredProduct.price) }}
          </KioskButton>
          <KioskButton 
            variant="secondary" 
            size="large" 
            icon="expand_more" 
            @click="scrollToProducts"
          >
            {{ t('menu.title') }}
          </KioskButton>
        </div>
      </div>
      
      <div class="menu-screen__hero-media">
        <img
          :src="featuredProduct?.image || '/images/cic/students.jpg'"
          :alt="featuredProductName"
          class="menu-screen__hero-image"
        >
      </div>
    </section>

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
        class="menu-screen__categories kiosk-pill-track kiosk-no-scrollbar" 
        :aria-label="t('menu.categories.all')"
      >
        <button
          v-for="cat in categoryList"
          :key="cat"
          type="button"
          class="menu-screen__category kiosk-pill"
          :class="{ 'is-active': cat === activeCategory }"
          :aria-pressed="cat === activeCategory"
          @click="onCategoryChange(cat)"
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

    <!-- Product Grid (55% height) -->
    <section 
      ref="productsSectionRef" 
      class="menu-screen__products" 
      :aria-label="t('menu.title')"
    >
      <!-- Skeleton Loading -->
      <div
        v-if="productStore.products.length === 0 && !error"
        class="menu-screen__grid"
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
        <div v-if="filteredProducts.length" class="menu-screen__grid">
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

    <!-- Cart Bar (Sticky Bottom) -->
    <footer
      v-if="!cartStore.isCartEmpty"
      class="menu-screen__cart-bar kiosk-lower-action-zone"
    >
      <div class="menu-screen__cart-summary">
        <span>{{ t('cart.itemCount', { count: cartStore.itemCount }) }}</span>
        <strong>{{ formatCurrency(cartTotalWithTax) }}</strong>
      </div>
      <div class="menu-screen__cart-actions">
        <KioskButton 
          variant="secondary" 
          size="large" 
          icon="add_circle" 
          @click="scrollToProducts"
        >
          {{ t('cart.addMore') }}
        </KioskButton>
        <KioskButton 
          variant="primary" 
          size="xlarge" 
          icon="shopping_cart_checkout" 
          @click="goToCheckout"
        >
          {{ t('cart.checkout') }}
        </KioskButton>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { Product } from 'shared/types/index'
import { SUPPORTED_LANGUAGES } from 'shared/constants/index'
import { CATEGORY_PRESENTATION, CATEGORY_TRANSLATION_KEYS } from '~/constants/kioskPresentation'
import { useCartAnimation } from '~/composables/useCartAnimation'
import { useKioskAudio } from '~/composables/useKioskAudio'
import { useKioskToast } from '~/composables/useKioskToast'
import { useCartStore } from '~/stores/cart.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useProductStore } from '~/stores/product.store'
import { useUiStore } from '~/stores/ui.store'
import { 
  buildMenuCategoryList, 
  isCustomMenuCategory, 
  matchesMenuCategory, 
  type MenuCategoryKey 
} from '~/utils/menuCategories'
import { formatCurrency } from '~/utils/formatCurrency'
import { useCookie, useI18n, useNuxtApp, useRouter } from '#imports'

const router = useRouter()
const { $i18n } = useNuxtApp()
const i18n = $i18n as {
  locale: { value: string }
  setLocale?: (locale: string) => Promise<void> | void
}

const productStore = useProductStore()
const cartStore = useCartStore()
const kioskStore = useKioskStore()
const uiStore = useUiStore()
const { t, locale } = useI18n()

const toast = useKioskToast()
const audio = useKioskAudio()
const cartAnimation = useCartAnimation()
const languageCookie = useCookie<string>('kiosk-lang')

const activeCategory = ref<MenuCategoryKey>('all')
const error = ref(false)
const searchQuery = ref('')
const productsSectionRef = ref<HTMLElement | null>(null)

const activeLanguage = computed(() => {
  return SUPPORTED_LANGUAGES.find((lang) => lang.code === uiStore.activeLanguage) ?? SUPPORTED_LANGUAGES[0]
})

const categoryList = computed(() => buildMenuCategoryList(productStore.categories, productStore.products))

const featuredProduct = computed(() => {
  return productStore.mealOfTheDay
    ?? productStore.products.find((product) => product.isCombo && product.stock > 0)
    ?? productStore.products.find((product) => product.stock > 0)
    ?? null
})

const featuredProductName = computed(() => {
  return featuredProduct.value ? productName(featuredProduct.value) : t('menu.mealOfTheDay')
})

const featuredProductDescription = computed(() => {
  if (!featuredProduct.value) return t('idle.announcements.combo')
  return featuredProduct.value.description[locale.value] || featuredProduct.value.description.en
})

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

const cartTotalWithTax = computed(() => {
  return cartStore.total + Math.round(cartStore.subtotal * 0.16)
})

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
  // Navigate to product detail with customization
  router.push(`/product/${product.id}`)
}

function scrollToProducts() {
  productsSectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function goToCheckout() {
  if (!cartStore.isCartEmpty) {
    router.push('/checkout')
  }
}

async function changeLanguage(code: string) {
  if (i18n.setLocale) {
    await i18n.setLocale(code)
  } else {
    i18n.locale.value = code
  }

  uiStore.setLanguage(code)
  languageCookie.value = code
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
  // Start session timer if not already running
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

/* Header */
.menu-screen__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  min-height: 96px;
  padding:
    calc(var(--kiosk-safe-top) + 16px)
    calc(var(--kiosk-safe-right) + 28px)
    14px
    calc(var(--kiosk-safe-left) + 28px);
  border-bottom: 1px solid rgba(92, 109, 112, 0.14);
  background: rgba(255, 253, 248, 0.94);
  box-shadow: 0 8px 24px rgba(72, 74, 71, 0.07);
  flex-shrink: 0;
  z-index: 20;
}

.menu-screen__brand {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 16px;
}

.menu-screen__logo {
  width: auto;
  height: 68px;
  max-width: 100px;
  object-fit: contain;
}

.menu-screen__brand-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.menu-screen__eyebrow {
  display: block;
  color: var(--kiosk-ember-strong);
  font-size: 0.78rem;
  font-weight: 1000;
  line-height: 1.1;
  text-transform: uppercase;
}

.menu-screen__brand h1 {
  margin: 0;
  color: var(--kiosk-text);
  font-family: var(--kiosk-display-font);
  font-size: clamp(1.6rem, 3vw, 3.8rem);
  font-weight: 900;
  line-height: 0.88;
  text-transform: uppercase;
}

.menu-screen__header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.menu-screen__icon-button,
.menu-screen__cart-button {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1px solid rgba(92, 109, 112, 0.16);
  border-radius: 999px;
  background: #ffffff;
  color: var(--kiosk-slate);
  box-shadow: var(--kiosk-shadow-soft);
  cursor: pointer;
  transition: all 0.2s ease;
}

.menu-screen__icon-button {
  padding: 10px 16px;
  min-height: 48px;
}

.menu-screen__cart-button {
  width: 64px;
  height: 64px;
  background: var(--kiosk-gold);
}

.menu-screen__cart-badge {
  position: absolute;
  top: -6px;
  right: -4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 30px;
  height: 30px;
  padding-inline: 8px;
  border-radius: 999px;
  background: var(--kiosk-danger);
  color: #ffffff;
  font-size: 0.82rem;
  font-weight: 1000;
  box-shadow: 0 8px 18px rgba(213, 0, 0, 0.24);
}

/* Hero Section */
.menu-screen__hero {
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(320px, 1.08fr);
  min-height: clamp(280px, 25vh, 480px);
  overflow: hidden;
  border-radius: 16px;
  margin: 24px 28px 0;
  background:
    linear-gradient(135deg, rgba(255, 242, 117, 0.9), rgba(255, 140, 66, 0.24)),
    #fffdf8;
  box-shadow: 0 18px 42px rgba(72, 74, 71, 0.1);
  flex-shrink: 0;
}

.menu-screen__hero-copy {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 14px;
  padding: clamp(24px, 4vw, 48px);
}

.menu-screen__hero-label {
  color: var(--kiosk-ember-strong);
  font-size: 0.82rem;
  font-weight: 1000;
  text-transform: uppercase;
}

.menu-screen__hero-copy h2 {
  margin: 0;
  color: var(--kiosk-text);
  font-family: var(--kiosk-display-font);
  font-size: clamp(2.5rem, 5vw, 5rem);
  font-weight: 900;
  line-height: 0.88;
  text-transform: uppercase;
}

.menu-screen__hero-copy p {
  max-width: 560px;
  margin: 0;
  color: var(--kiosk-text-muted);
  font-size: clamp(1rem, 1.6vw, 1.28rem);
  font-weight: 800;
  line-height: 1.35;
}

.menu-screen__hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 8px;
}

.menu-screen__hero-media {
  position: relative;
  min-height: 280px;
  overflow: hidden;
}

.menu-screen__hero-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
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
  transition: all 0.2s ease;
  min-height: 44px;
}

.menu-screen__category:hover {
  background: rgba(92, 109, 112, 0.06);
}

.menu-screen__category.is-active {
  background: var(--kiosk-ember);
  color: #ffffff;
  border-color: var(--kiosk-ember);
  box-shadow: 0 4px 12px rgba(255, 140, 66, 0.3);
}

/* Product Grid */
.menu-screen__products {
  flex: 1;
  overflow-y: auto;
  padding: 0 28px 180px;
  scroll-margin-top: 140px;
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
  background: linear-gradient(90deg, #f0ebe3 25%, #e8e2d8 50%, #f0ebe3 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

.menu-screen__skeleton-line {
  height: 22px;
  width: 56%;
  border-radius: 999px;
  background: linear-gradient(90deg, #f0ebe3 25%, #e8e2d8 50%, #f0ebe3 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

.menu-screen__skeleton-line--wide {
  width: 82%;
}

.menu-screen__skeleton-button {
  height: 64px;
  width: 44%;
  margin-top: auto;
  border-radius: 999px;
  background: linear-gradient(90deg, #f0ebe3 25%, #e8e2d8 50%, #f0ebe3 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

@keyframes shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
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

/* Cart Bar */
.menu-screen__cart-bar {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding:
    18px
    calc(var(--kiosk-safe-right) + 32px)
    calc(var(--kiosk-safe-bottom) + 18px)
    calc(var(--kiosk-safe-left) + 32px);
  border-top: 1px solid rgba(92, 109, 112, 0.18);
  background: rgba(255, 253, 248, 0.98);
  box-shadow: 0 -18px 42px rgba(72, 74, 71, 0.12);
}

.menu-screen__cart-summary {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.menu-screen__cart-summary span {
  color: var(--kiosk-text-muted);
  font-size: 0.92rem;
  font-weight: 1000;
}

.menu-screen__cart-summary strong {
  color: var(--kiosk-ember-strong);
  font-family: var(--kiosk-display-font);
  font-size: clamp(2rem, 3vw, 3.5rem);
  font-weight: 900;
  line-height: 0.86;
}

.menu-screen__cart-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 12px;
}

/* Responsive */
@media (orientation: landscape) and (min-width: 1180px) {
  .menu-screen__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

:global(html.orientation-portrait) .menu-screen__hero {
  grid-template-columns: 1fr;
}

:global(html.orientation-portrait) .menu-screen__hero-media {
  min-height: 320px;
  order: -1;
}

:global(html.layout-stack) .menu-screen__header,
:global(html.viewport-phone) .menu-screen__header,
:global(html.viewport-compact) .menu-screen__header {
  padding-inline: calc(var(--kiosk-safe-left) + 14px) calc(var(--kiosk-safe-right) + 14px);
}

:global(html.layout-stack) .menu-screen__brand h1 {
  display: none;
}

:global(html.layout-stack) .menu-screen__logo {
  height: 54px;
}

:global(html.layout-stack) .menu-screen__hero {
  margin: 16px 14px 0;
}

:global(html.layout-stack) .menu-screen__toolbar {
  grid-template-columns: 1fr;
  margin: 14px 14px 18px;
}

:global(html.layout-stack) .menu-screen__products {
  padding-inline: calc(var(--kiosk-safe-left) + 14px) calc(var(--kiosk-safe-right) + 14px);
}

:global(html.layout-stack) .menu-screen__grid,
:global(html.viewport-phone) .menu-screen__grid,
:global(html.viewport-compact) .menu-screen__grid {
  grid-template-columns: 1fr;
}

:global(html.layout-stack) .menu-screen__cart-bar,
:global(html.viewport-phone) .menu-screen__cart-bar,
:global(html.viewport-compact) .menu-screen__cart-bar {
  align-items: stretch;
  flex-direction: column;
  padding-inline: calc(var(--kiosk-safe-left) + 14px) calc(var(--kiosk-safe-right) + 14px);
}

:global(html.layout-stack) .menu-screen__cart-actions {
  flex-direction: column;
}
</style>
