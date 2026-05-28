<template>
  <div class="w-full h-full m-0 p-0 flex flex-col overflow-hidden bg-white" @click="kioskStore.heartbeat()">

    <!-- ═══════════ HEADER ═══════════ -->
    <header class="h-20 flex-shrink-0 flex items-center justify-between px-4 border-b border-[#d1c5b4]/60 bg-white/95">
      <NuxtImg
        src="/LOGO.png"
        alt="Logo"
        class="h-14 w-auto object-contain"
      />

      <ClientOnly>
        <el-dropdown trigger="click" @command="changeLanguage">
          <button
            type="button"
            class="flex items-center gap-2 pl-3 pr-2 py-2 rounded-full bg-white/90 border border-[#d1c5b4]/80 shadow-sm
                   transition-colors hover:border-[#146e68]/30"
          >
            <FlagIcon :country-code="activeLanguage.flag" :size="26" />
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
          <div class="w-12 h-12" />
        </template>
      </ClientOnly>
    </header>

    <!-- ═══════════ MIDDLE: SIDEBAR + PRODUCTS ═══════════ -->
    <div class="flex-1 min-h-0 flex overflow-hidden bg-[#f7f1e7]">
      <!-- Left: Category Sidebar -->
      <aside class="w-48 flex-shrink-0 bg-white/96 flex flex-col gap-2 overflow-y-auto px-3 py-3 border-r border-[#d1c5b4]/60">
        <button
          v-for="cat in categoryList"
          :key="cat"
          type="button"
          class="flex min-h-[84px] items-center gap-3 px-4 py-4 rounded-2xl text-left font-bold text-base
                 transition-all duration-200 flex-shrink-0
                 focus-visible:outline-2 focus-visible:outline-[#146e68] focus-visible:outline-offset-2"
          :class="cat === activeCategory
            ? 'bg-[#146e68] text-white shadow-md'
            : 'text-[#1a202c] hover:bg-[#e8e2d8]'"
          @click="onCategoryChange(cat)"
        >
          <span
            class="w-10 h-10 flex items-center justify-center rounded-xl flex-shrink-0"
            :class="cat === activeCategory ? 'bg-white/20' : 'bg-[#f0ebe3]'"
          >
            <KioskIcon
              :name="getCatPresentation(cat).icon"
              size="md"
              :tone="cat === activeCategory ? 'white' : getCatPresentation(cat).tone"
              :filled="cat === activeCategory || Boolean(getCatPresentation(cat).filled)"
            />
          </span>
          <span class="leading-tight">{{ getCatLabel(cat) }}</span>
        </button>
      </aside>

      <!-- Right: Search + Product Grid -->
      <main class="flex-1 min-h-0 overflow-y-auto">
        <!-- Loading -->
        <div
          v-if="productStore.products.length === 0 && !error"
          class="grid grid-cols-2 gap-4 p-4 md:p-5"
        >
          <div v-for="i in 6" :key="i" class="bg-white/90 rounded-3xl p-4 animate-pulse border border-[#d1c5b4]/70">
            <div class="bg-gray-200/70 rounded-2xl aspect-[4/3] mb-4" />
            <div class="bg-gray-200/70 rounded-lg h-5 w-3/4 mb-3" />
            <div class="bg-gray-200/70 rounded-lg h-8 w-1/3" />
          </div>
        </div>

        <!-- Error -->
        <div
          v-else-if="error"
          class="m-4 md:m-5 flex flex-col items-center justify-center gap-5 bg-white/90 rounded-3xl border border-[#d1c5b4]/70 min-h-[400px]"
        >
          <KioskIcon name="warning" size="xl" tone="danger" :filled="true" />
          <p class="font-bold text-lg text-[#1a202c]">{{ t('common.error') }}</p>
          <button
            class="bg-[#146e68] text-white px-8 py-3 rounded-2xl font-bold text-base shadow-md
                   hover:bg-[#0f5a55] transition-colors"
            @click="loadProducts"
          >
            {{ t('common.retry') }}
          </button>
        </div>

        <!-- Loaded: Search + Content -->
        <template v-else>
          <!-- Search Bar -->
          <div class="sticky top-0 z-10 bg-[#f7f1e7] px-4 md:px-5 pt-4 md:pt-5 pb-3">
            <KioskInput
              v-model="searchQuery"
              :placeholder="t('menu.search.placeholder')"
              prefix-icon="search"
              clearable
            />
          </div>

          <!-- Products Grid -->
          <div
            v-if="filteredProducts.length"
            class="grid grid-cols-2 gap-4 px-4 md:px-5 pb-4"
          >
            <MenuProductCard
              v-for="product in filteredProducts"
              :key="product.id"
              :product="product"
              @add-to-cart="onAddToCart"
            />
          </div>

          <!-- No results -->
          <div
            v-else
            class="mx-4 md:mx-5 mb-4 flex flex-col items-center justify-center gap-3 bg-white/90 rounded-3xl border border-[#d1c5b4]/70 min-h-[400px]"
          >
            <KioskIcon name="search_off" size="xl" tone="steel" />
            <p class="font-bold text-lg text-[#1a202c]">{{ t('menu.search.noResults') }}</p>
          </div>
        </template>
      </main>
    </div>

    <!-- ═══════════ STICKY BOTTOM BAR ═══════════ -->
    <footer
      v-if="!cartStore.isCartEmpty"
      class="h-24 flex-shrink-0 bg-white/98 border-t border-[#d1c5b4]/80 shadow-[0_-8px_30px_rgba(24,23,19,0.1)]
             flex items-center justify-between px-8"
    >
      <div class="flex items-center gap-4">
        <span
          class="inline-flex items-center justify-center min-w-[44px] h-11 px-3 rounded-full bg-[#da291c] text-white font-black text-base shadow-sm"
        >
          {{ cartStore.itemCount }}
        </span>
        <strong class="text-3xl font-black text-[#ffbc0d] drop-shadow-sm">
          {{ formatCurrency(cartStore.total) }}
        </strong>
      </div>

      <button
        class="bg-[#da291c] hover:bg-[#b82216] active:bg-[#a31e13] text-white text-xl font-bold px-10 py-4 rounded-2xl
               shadow-lg transition-colors duration-200 flex items-center gap-3"
        @click="router.push('/checkout')"
      >
        <KioskIcon name="shopping_cart_checkout" size="md" tone="white" />
        {{ t('cart.checkout') }}
      </button>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { Product, Category } from 'shared/types/index'
import { SUPPORTED_LANGUAGES } from 'shared/constants/index'
import { CATEGORY_PRESENTATION, CATEGORY_TRANSLATION_KEYS } from '~/constants/kioskPresentation'
import { useCartAnimation } from '~/composables/useCartAnimation'
import { useKioskAudio } from '~/composables/useKioskAudio'
import { useKioskToast } from '~/composables/useKioskToast'
import { useCartStore } from '~/stores/cart.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useProductStore } from '~/stores/product.store'
import { useUiStore } from '~/stores/ui.store'
import { buildMenuCategoryList, isCustomMenuCategory, matchesMenuCategory, type MenuCategoryKey } from '~/utils/menuCategories'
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

const activeLanguage = computed(() => {
  return SUPPORTED_LANGUAGES.find((lang) => lang.code === uiStore.activeLanguage) ?? SUPPORTED_LANGUAGES[0]
})

const categoryList = computed(() => buildMenuCategoryList(productStore.categories, productStore.products))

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
    return name.includes(query)
  })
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

  productStore.setFilter('category', category as Category)
}

async function addProduct(product: Product) {
  try {
    cartStore.addItem(product, 'regular')
    toast.showSuccess(t('menu.addedToast', { name: productName(product) }), formatCurrency(product.price))
    await audio.playAddToCart()
    await cartAnimation.bounceCart()
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    toast.showError(t('common.error') + ': ' + message)
  }
}

function onAddToCart(product: Product) {
  addProduct(product)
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
})
</script>
