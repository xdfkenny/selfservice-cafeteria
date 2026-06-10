<template>
  <div v-if="product" class="product-detail kiosk-hardware-shell" @click="kioskStore.heartbeat()">
    <!-- Header -->
    <header class="product-detail__header">
      <button type="button" class="product-detail__back" @click="goBack">
        <KioskIcon name="arrow_back" size="md" />
      </button>
      <h1 class="product-detail__title">{{ productName }}</h1>
      <div class="product-detail__header-spacer" />
    </header>

    <!-- Scrollable Content -->
    <main class="product-detail__scroll">
      <!-- Hero Image (Top 35%) -->
      <section class="product-detail__hero" aria-label="Product image">
        <img
          :src="productImageSrc"
          :alt="productName"
          class="product-detail__hero-image"
          @error="useFallbackImage"
        >
        <div class="product-detail__hero-gradient" />
      </section>

      <!-- Product Info (Next 15%) -->
      <section class="product-detail__info" aria-label="Product information">
        <span class="product-detail__category">{{ productCategoryLabel }}</span>
        <h2 class="product-detail__name">{{ productName }}</h2>
        <p class="product-detail__description">{{ productDescription }}</p>
        <div class="product-detail__meta">
          <span class="product-detail__calories">
            <KioskIcon name="local_fire_department" size="sm" tone="warning" />
            {{ baseNutrition.calories }} {{ t('product.nutrition.calories') }}
          </span>
        </div>
      </section>

      <!-- Customization Wizard (Next 40%) -->
      <section class="product-detail__customization" aria-label="Customization options">
        <!-- Size Selection -->
        <div class="product-detail__section">
          <h3 class="product-detail__section-title">{{ t('product.size') }}</h3>
          <div class="product-detail__options" role="radiogroup">
            <label
              v-for="size in portionSizes"
              :key="size.key"
              class="product-detail__option"
              :class="{ 'is-selected': selectedPortion === size.key }"
            >
              <input
                v-model="selectedPortion"
                type="radio"
                :value="size.key"
                class="sr-only"
              >
              <span class="product-detail__option-label">{{ sizeLabel(size) }}</span>
              <span v-if="size.priceModifier !== 0" class="product-detail__option-price">
                {{ size.priceModifier > 0 ? '+' : '' }}{{ formatCurrency(size.priceModifier) }}
              </span>
            </label>
          </div>
        </div>

        <!-- Customizations -->
        <div v-if="product.customizations?.length" class="product-detail__section">
          <h3 class="product-detail__section-title">{{ t('product.customizations.title') }}</h3>
          <div class="product-detail__options">
            <label
              v-for="option in product.customizations"
              :key="option.id"
              class="product-detail__option"
              :class="{ 'is-selected': selectedCustomizations.includes(option.id) }"
            >
              <input
                v-model="selectedCustomizations"
                type="checkbox"
                :value="option.id"
                class="sr-only"
              >
              <span class="product-detail__option-label">{{ customizationLabel(option) }}</span>
              <span v-if="option.priceModifier !== 0" class="product-detail__option-price">
                {{ option.priceModifier > 0 ? '+' : '' }}{{ formatCurrency(option.priceModifier) }}
              </span>
            </label>
          </div>
        </div>

        <!-- Nutritional Info Accordion -->
        <details class="product-detail__accordion">
          <summary class="product-detail__accordion-header">
            <span>{{ t('product.nutrition.title') }}</span>
            <KioskIcon name="expand_more" size="sm" />
          </summary>
          
          <div class="product-detail__nutrition">
            <div class="product-detail__nutrition-row">
              <span>{{ t('product.nutrition.calories') }}</span>
              <strong>{{ currentNutrition.calories }}</strong>
            </div>
            <div class="product-detail__nutrition-row">
              <span>{{ t('product.nutrition.protein') }}</span>
              <strong>{{ currentNutrition.protein }}g</strong>
            </div>
            <div class="product-detail__nutrition-row">
              <span>{{ t('product.nutrition.carbs') }}</span>
              <strong>{{ currentNutrition.carbs }}g</strong>
            </div>
            <div class="product-detail__nutrition-row">
              <span>{{ t('product.nutrition.fat') }}</span>
              <strong>{{ currentNutrition.fat }}g</strong>
            </div>
            <div class="product-detail__nutrition-row">
              <span>{{ t('product.nutrition.sodium') }}</span>
              <strong>{{ currentNutrition.sodium }}mg</strong>
            </div>
          </div>
        </details>

        <!-- Allergens -->
        <div v-if="product.allergens.length" class="product-detail__allergens">
          <span class="product-detail__allergens-label">
            <KioskIcon name="warning" size="sm" tone="danger" />
            {{ t('product.allergens.title') }}:
          </span>
          <span
            v-for="allergen in product.allergens"
            :key="allergen"
            class="product-detail__allergen-tag"
          >
            {{ t(`allergens.${allergen}`) }}
          </span>
        </div>
      </section>
    </main>

    <!-- Sticky Footer (Bottom 10%) -->
    <footer class="product-detail__footer">
      <div class="product-detail__quantity">
        <button
          type="button"
          class="product-detail__quantity-btn"
          :disabled="quantity <= 1"
          @click="quantity--"
        >
          <KioskIcon name="remove" size="md" />
        </button>
        <span class="product-detail__quantity-value">{{ quantity }}</span>
        <button
          type="button"
          class="product-detail__quantity-btn"
          :disabled="quantity >= 20"
          @click="quantity++"
        >
          <KioskIcon name="add" size="md" />
        </button>
      </div>

      <div class="product-detail__price">
        <span class="product-detail__price-label">{{ t('product.total') }}</span>
        <strong class="product-detail__price-value">{{ formatCurrency(totalPrice) }}</strong>
      </div>

      <KioskButton
        variant="primary"
        size="xlarge"
        icon="add_shopping_cart"
        @click="addToCart"
      >
        {{ t('product.addToOrder') }}
      </KioskButton>
    </footer>
  </div>

  <!-- Loading State -->
  <div v-else class="product-detail__loading">
    <div class="product-detail__skeleton">
      <div class="product-detail__skeleton-image kiosk-shimmer" />
      <div class="product-detail__skeleton-line kiosk-shimmer" />
      <div class="product-detail__skeleton-line--short kiosk-shimmer" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import type { Product, PortionSize, CustomizationOption } from 'shared/types/index'
import { useCartStore } from '~/stores/cart.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useProductStore } from '~/stores/product.store'
import { useKioskToast } from '~/composables/useKioskToast'
import { useKioskAudio } from '~/composables/useKioskAudio'
import { CATEGORY_TRANSLATION_KEYS } from '~/constants/kioskPresentation'
import { formatCurrency } from '~/utils/formatCurrency'
import { useRoute, useRouter, useI18n } from '#imports'

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const cartStore = useCartStore()
const kioskStore = useKioskStore()
const productStore = useProductStore()
const toast = useKioskToast()
const audio = useKioskAudio()
const PRODUCT_IMAGE_FALLBACK = '/images/placeholder-product.svg'

const product = ref<Product | null>(null)
const productImageSrc = ref(PRODUCT_IMAGE_FALLBACK)
const selectedPortion = ref<string>('regular')
const selectedCustomizations = ref<string[]>([])
const quantity = ref(1)

const productName = computed(() => {
  if (!product.value) return ''
  return product.value.name[locale.value] || product.value.name.en
})

const productDescription = computed(() => {
  if (!product.value) return ''
  return product.value.description[locale.value] || product.value.description.en
})

const productCategoryLabel = computed(() => {
  if (!product.value) return ''
  const translationKey = CATEGORY_TRANSLATION_KEYS[product.value.category]
  return translationKey ? t(translationKey) : product.value.sourceCategoryName || product.value.category
})

const portionSizes = computed(() => {
  if (!product.value) return []
  return product.value.portionSizes
})

const basePrice = computed(() => {
  if (!product.value) return 0
  return product.value.price
})

const portionModifier = computed(() => {
  const size = portionSizes.value.find((p: PortionSize) => p.key === selectedPortion.value)
  return size?.priceModifier ?? 0
})

const customizationsModifier = computed(() => {
  if (!product.value?.customizations) return 0
  return selectedCustomizations.value.reduce((sum: number, id: string) => {
    const opt = product.value!.customizations!.find((c: CustomizationOption) => c.id === id)
    return sum + (opt?.priceModifier ?? 0)
  }, 0)
})

const unitPrice = computed(() => {
  return basePrice.value + portionModifier.value + customizationsModifier.value
})

const totalPrice = computed(() => {
  return unitPrice.value * quantity.value
})

const baseNutrition = computed(() => {
  if (!product.value) return { calories: 0, protein: 0, carbs: 0, fat: 0, sodium: 0, sugar: 0 }
  return product.value.nutrition
})

const currentNutrition = computed(() => {
  const base = baseNutrition.value
  // Simple multiplier based on portion size
  const multiplier = selectedPortion.value === 'large' ? 1.3 : selectedPortion.value === 'small' ? 0.8 : 1
  return {
    calories: Math.round(base.calories * multiplier),
    protein: Math.round(base.protein * multiplier * 10) / 10,
    carbs: Math.round(base.carbs * multiplier * 10) / 10,
    fat: Math.round(base.fat * multiplier * 10) / 10,
    sodium: Math.round(base.sodium * multiplier),
    sugar: Math.round(base.sugar * multiplier * 10) / 10,
  }
})

function sizeLabel(size: PortionSize) {
  return size.label[locale.value] || size.label.en
}

function customizationLabel(option: CustomizationOption) {
  return option.label[locale.value] || option.label.en
}

function useFallbackImage() {
  if (productImageSrc.value !== PRODUCT_IMAGE_FALLBACK) {
    productImageSrc.value = PRODUCT_IMAGE_FALLBACK
  }
}

async function loadProduct() {
  const productId = route.params.id as string
  if (!productId) {
    router.push('/menu')
    return
  }

  // Try to find in store first
  let found = productStore.products.find((p: Product) => p.id === productId)
  
  if (!found) {
    // Fetch if not available
    await productStore.fetchProducts()
    found = productStore.products.find((p: Product) => p.id === productId)
  }

  if (!found) {
    router.push('/menu')
    return
  }

  product.value = found
  productImageSrc.value = found.image || PRODUCT_IMAGE_FALLBACK
  // Set default portion
  const defaultSize = found.portionSizes.find((p: PortionSize) => p.key === 'regular')
  selectedPortion.value = defaultSize?.key || found.portionSizes[0]?.key || 'regular'
}

function addToCart() {
  if (!product.value) return

  const customizationLabels = selectedCustomizations.value.map((id: string) => {
    const opt = product.value!.customizations?.find((c: CustomizationOption) => c.id === id)
    return opt ? (opt.label[locale.value] || opt.label.en) : id
  })

  try {
    for (let i = 0; i < quantity.value; i++) {
      cartStore.addItem(product.value, selectedPortion.value as any, customizationLabels)
    }

    toast.showSuccess(
      t('menu.addedToast', { name: productName.value }),
      formatCurrency(totalPrice.value)
    )

    audio.playAddToCart()

    if (import.meta.client && 'vibrate' in navigator) {
      navigator.vibrate([30, 50, 30])
    }

    router.push('/menu')
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    toast.showError(t('common.error') + ': ' + message)
  }
}

function goBack() {
  router.push('/menu')
}

onMounted(() => {
  loadProduct()
})
</script>

<style scoped>
.product-detail {
  height: 100dvh;
  display: flex;
  flex-direction: column;
  background: #fbf7f0;
}

/* Header */
.product-detail__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 72px;
  padding:
    calc(var(--kiosk-safe-top) + 12px)
    calc(var(--kiosk-safe-right) + 20px)
    12px
    calc(var(--kiosk-safe-left) + 20px);
  border-bottom: 1px solid rgba(92, 109, 112, 0.14);
  background: rgba(255, 253, 248, 0.94);
  flex-shrink: 0;
  z-index: 20;
}

.product-detail__back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border: 1px solid rgba(92, 109, 112, 0.16);
  border-radius: 999px;
  background: #ffffff;
  color: var(--kiosk-slate);
  cursor: pointer;
  transition: all var(--duration-fast) var(--ease-spring);
  flex-shrink: 0;
}

.product-detail__back:hover {
  background: rgba(255, 140, 66, 0.08);
  border-color: rgba(255, 140, 66, 0.3);
}

.product-detail__title {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.4rem;
  font-weight: 900;
  text-transform: uppercase;
  color: var(--kiosk-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-detail__header-spacer {
  width: 48px;
  flex-shrink: 0;
}

/* Scrollable Content */
.product-detail__scroll {
  flex: 1;
  overflow-y: auto;
  padding-bottom: 120px;
}

/* Hero Image */
.product-detail__hero {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: linear-gradient(135deg, #f5f0e8, #ebe4d8);
}

.product-detail__hero-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.product-detail__hero-gradient {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 40%;
  background: linear-gradient(180deg, transparent, rgba(0, 0, 0, 0.3));
}

/* Product Info */
.product-detail__info {
  padding: 24px 28px 16px;
}

.product-detail__category {
  font-size: 0.78rem;
  font-weight: 1000;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--kiosk-ember-strong);
}

.product-detail__name {
  margin: 8px 0 0;
  font-family: var(--kiosk-display-font);
  font-size: clamp(2rem, 4vw, 3.2rem);
  font-weight: 900;
  line-height: 1;
  text-transform: uppercase;
  color: var(--kiosk-text);
}

.product-detail__description {
  margin: 12px 0 0;
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
  line-height: 1.4;
}

.product-detail__meta {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
}

.product-detail__calories {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.92rem;
  font-weight: 800;
  color: var(--kiosk-text-muted);
}

/* Customization */
.product-detail__customization {
  padding: 0 28px;
}

.product-detail__section {
  margin-bottom: 24px;
}

.product-detail__section-title {
  margin: 0 0 12px;
  font-family: var(--kiosk-display-font);
  font-size: 1.2rem;
  font-weight: 900;
  text-transform: uppercase;
  color: var(--kiosk-text);
}

.product-detail__options {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.product-detail__option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px;
  border: 2px solid rgba(92, 109, 112, 0.14);
  border-radius: 12px;
  background: #ffffff;
  cursor: pointer;
  transition: all var(--duration-fast) var(--ease-spring);
}

.product-detail__option:hover {
  border-color: rgba(255, 140, 66, 0.3);
  background: rgba(255, 140, 66, 0.02);
}

.product-detail__option.is-selected {
  border-color: var(--kiosk-ember);
  background: linear-gradient(135deg, rgba(255, 140, 66, 0.08), rgba(255, 242, 117, 0.1));
  box-shadow: 0 4px 12px rgba(255, 140, 66, 0.1);
}

.product-detail__option-label {
  font-weight: 800;
  font-size: 1rem;
  color: var(--kiosk-text);
}

.product-detail__option-price {
  font-weight: 900;
  font-size: 0.92rem;
  color: var(--kiosk-ember-strong);
}

/* Accordion */
.product-detail__accordion {
  margin-bottom: 24px;
  border: 2px solid rgba(92, 109, 112, 0.14);
  border-radius: 12px;
  background: #ffffff;
  overflow: hidden;
}

.product-detail__accordion-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  font-family: var(--kiosk-display-font);
  font-size: 1.2rem;
  font-weight: 900;
  text-transform: uppercase;
  color: var(--kiosk-text);
  cursor: pointer;
  list-style: none;
}

.product-detail__accordion-header::-webkit-details-marker {
  display: none;
}

.product-detail__nutrition {
  padding: 0 20px 16px;
}

.product-detail__nutrition-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 0;
  border-bottom: 1px solid rgba(92, 109, 112, 0.1);
}

.product-detail__nutrition-row:last-child {
  border-bottom: none;
}

.product-detail__nutrition-row span {
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

.product-detail__nutrition-row strong {
  font-weight: 900;
  color: var(--kiosk-text);
}

/* Allergens */
.product-detail__allergens {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 16px 20px;
  margin-bottom: 24px;
  border: 1px solid rgba(213, 0, 0, 0.2);
  border-radius: 12px;
  background: rgba(213, 0, 0, 0.04);
}

.product-detail__allergens-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 800;
  font-size: 0.92rem;
  color: var(--kiosk-danger);
}

.product-detail__allergen-tag {
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(213, 0, 0, 0.1);
  color: var(--kiosk-danger);
  font-size: 0.82rem;
  font-weight: 800;
}

/* Sticky Footer */
.product-detail__footer {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding:
    16px
    calc(var(--kiosk-safe-right) + 28px)
    calc(var(--kiosk-safe-bottom) + 16px)
    calc(var(--kiosk-safe-left) + 28px);
  border-top: 1px solid rgba(92, 109, 112, 0.18);
  background: rgba(255, 253, 248, 0.98);
  box-shadow: 0 -18px 42px rgba(72, 74, 71, 0.12);
}

.product-detail__quantity {
  display: flex;
  align-items: center;
  gap: 8px;
}

.product-detail__quantity-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border: 2px solid rgba(92, 109, 112, 0.16);
  border-radius: 12px;
  background: #ffffff;
  color: var(--kiosk-slate);
  cursor: pointer;
  transition: all var(--duration-fast) var(--ease-spring);
}

.product-detail__quantity-btn:hover {
  border-color: var(--kiosk-ember);
  background: rgba(255, 140, 66, 0.08);
}

.product-detail__quantity-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.product-detail__quantity-value {
  min-width: 40px;
  text-align: center;
  font-family: var(--kiosk-display-font);
  font-size: 1.6rem;
  font-weight: 900;
  color: var(--kiosk-text);
}

.product-detail__price {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}

.product-detail__price-label {
  font-size: 0.78rem;
  font-weight: 1000;
  text-transform: uppercase;
  color: var(--kiosk-text-muted);
}

.product-detail__price-value {
  font-family: var(--kiosk-display-font);
  font-size: 2rem;
  font-weight: 900;
  color: var(--kiosk-ember-strong);
  line-height: 1;
}

/* Loading */
.product-detail__loading {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100dvh;
  padding: 40px;
}

.product-detail__skeleton {
  width: 100%;
  max-width: 600px;
}

.product-detail__skeleton-image {
  aspect-ratio: 16 / 10;
  border-radius: 16px;
  margin-bottom: 24px;
}

.product-detail__skeleton-line {
  height: 32px;
  border-radius: 999px;
  margin-bottom: 12px;
}

.product-detail__skeleton-line--short {
  width: 60%;
  height: 24px;
}

/* Responsive */
</style>

<style>
html.layout-stack .product-detail__header {
  padding-inline: calc(var(--kiosk-safe-left) + 14px) calc(var(--kiosk-safe-right) + 14px);
}

html.layout-stack .product-detail__info,
html.layout-stack .product-detail__customization {
  padding-inline: calc(var(--kiosk-safe-left) + 14px) calc(var(--kiosk-safe-right) + 14px);
}

html.layout-stack .product-detail__footer {
  flex-direction: column;
  align-items: stretch;
  padding-inline: calc(var(--kiosk-safe-left) + 14px) calc(var(--kiosk-safe-right) + 14px);
}

html.layout-stack .product-detail__price {
  align-items: center;
}
</style>

<style scoped>
/* Screen reader only */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border-width: 0;
}
</style>
