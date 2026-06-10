<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Product } from 'shared/types/index'
import { CATEGORY_TRANSLATION_KEYS } from '~/constants/kioskPresentation'
import { useI18n } from '#imports'

const PRODUCT_IMAGE_FALLBACK = '/images/placeholder-product.svg'

const props = defineProps<{
  product: Product
  featured?: boolean
}>()

const emit = defineEmits<{
  addToCart: [product: Product]
  customize: [product: Product]
}>()

const { t, locale } = useI18n()
const imageSrc = ref(props.product.image || PRODUCT_IMAGE_FALLBACK)

watch(() => props.product.image, (nextImage) => {
  imageSrc.value = nextImage || PRODUCT_IMAGE_FALLBACK
})

const productName = computed(() => {
  return props.product.name[locale.value] || props.product.name.en
})

const productDescription = computed(() => {
  return props.product.description[locale.value] || props.product.description.en
})

const formattedPrice = computed(() => {
  return `$${props.product.price.toFixed(2)}`
})

const categoryLabel = computed(() => {
  const translationKey = CATEGORY_TRANSLATION_KEYS[props.product.category]
  return translationKey ? t(translationKey) : props.product.sourceCategoryName || props.product.category
})

const isOutOfStock = computed(() => props.product.stock === 0)
const isLowStock = computed(() => props.product.stock > 0 && props.product.stock < 5)
const quickAddLabel = computed(() => t('menu.quickAddNamed', { name: productName.value }))
const customizeLabel = computed(() => t('menu.customizeNamed', { name: productName.value }))

function handleQuickAdd(e: Event) {
  e.stopPropagation()
  if (isOutOfStock.value) return
  emit('addToCart', props.product)
}

function handleCustomize(e: Event) {
  e.stopPropagation()
  if (isOutOfStock.value) return
  emit('customize', props.product)
}

function useFallbackImage() {
  if (imageSrc.value !== PRODUCT_IMAGE_FALLBACK) {
    imageSrc.value = PRODUCT_IMAGE_FALLBACK
  }
}
</script>

<template>
  <article
    class="menu-product-card"
    :class="{ 
      'is-featured': featured,
      'is-out-of-stock': isOutOfStock,
      'is-low-stock': isLowStock
    }"
    :aria-label="`${productName}, ${product.nutrition.calories} calories, ${formattedPrice}`"
  >
    <!-- Image Area -->
    <div class="menu-product-card__image-wrapper">
      <img
        :src="imageSrc"
        :alt="productName"
        class="menu-product-card__image"
        loading="lazy"
        @error="useFallbackImage"
      >
      
      <!-- Badges -->
      <div class="menu-product-card__badges">
        <span v-if="product.isMealOfTheDay" class="menu-product-card__badge menu-product-card__badge--new"
        >
          {{ t('product.mealOfTheDay') }}
        </span>
        <span v-if="isOutOfStock" class="menu-product-card__badge menu-product-card__badge--unavailable"
        >
          {{ t('product.unavailable') }}
        </span>
        <span v-else-if="isLowStock" class="menu-product-card__badge menu-product-card__badge--limited"
        >
          {{ t('product.limited') }}
        </span>
      </div>
      
      <!-- Dietary Icons -->
      <div v-if="product.dietary.length" class="menu-product-card__dietary">
        <span
          v-for="diet in product.dietary.slice(0, 3)"
          :key="diet"
          class="menu-product-card__dietary-icon"
          :title="diet"
        >
          <DietaryBadge :type="diet" size="sm" />
        </span>
      </div>
    </div>

    <!-- Content Area -->
    <div class="menu-product-card__content">
      <span class="menu-product-card__category">{{ categoryLabel }}</span>
      
      <h2 class="menu-product-card__name">{{ productName }}</h2>
      
      <p v-if="productDescription" class="menu-product-card__description">
        {{ productDescription }}
      </p>
      
      <div class="menu-product-card__meta">
        <span class="menu-product-card__calories">
          {{ product.nutrition.calories }} {{ t('product.nutrition.calories') }}
        </span>
      </div>
      
      <div class="menu-product-card__price-row">
        <span class="menu-product-card__price">{{ formattedPrice }}</span>
        
        <!-- Quick Add Button (FAB) -->
        <button
          type="button"
          class="menu-product-card__quick-add"
          :disabled="isOutOfStock"
          :aria-label="quickAddLabel"
          @click="handleQuickAdd"
        >
          <KioskIcon name="add" :size="19" color="#ffffff" />
        </button>
      </div>
      
      <!-- Customize Link -->
      <button
        v-if="!isOutOfStock"
        type="button"
        class="menu-product-card__customize"
        :aria-label="customizeLabel"
        @click="handleCustomize"
      >
        {{ t('menu.customize') }}
      </button>
    </div>
  </article>
</template>

<style scoped>
.menu-product-card {
  display: flex;
  flex-direction: column;
  border-radius: 16px;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  overflow: hidden;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  position: relative;
}

.menu-product-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  transform: translateY(-2px);
}

.menu-product-card:active {
  transform: scale(0.98);
}

.menu-product-card.is-featured {
  box-shadow: 0 8px 24px rgba(255, 140, 66, 0.15);
  border: 2px solid rgba(255, 140, 66, 0.2);
}

.menu-product-card.is-out-of-stock {
  opacity: 0.4;
}

.menu-product-card.is-out-of-stock .menu-product-card__image {
  filter: grayscale(0.8);
}

.menu-product-card.is-low-stock {
  border: 1px solid rgba(255, 140, 66, 0.3);
}

/* Image Area */
.menu-product-card__image-wrapper {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: linear-gradient(135deg, #f5f0e8, #ebe4d8);
}

.menu-product-card__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform var(--duration-normal) var(--ease-spring);
}

.menu-product-card:hover .menu-product-card__image {
  transform: scale(1.05);
}

/* Badges */
.menu-product-card__badges {
  position: absolute;
  top: 12px;
  left: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.menu-product-card__badge {
  display: inline-flex;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.menu-product-card__badge--new {
  background: var(--kiosk-panel-deep);
  color: #ffffff;
}

.menu-product-card__badge--unavailable {
  background: rgba(213, 0, 0, 0.9);
  color: #ffffff;
}

.menu-product-card__badge--limited {
  background: var(--kiosk-ember-strong);
  color: #ffffff;
}

/* Dietary Icons */
.menu-product-card__dietary {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  gap: 6px;
}

.menu-product-card__dietary-icon {
  display: inline-flex;
}

/* Content Area */
.menu-product-card__content {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
  flex: 1;
}

.menu-product-card__category {
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--kiosk-text-muted);
}

.menu-product-card__name {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.2rem;
  font-weight: 800;
  line-height: 1.2;
  color: var(--kiosk-text);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.menu-product-card__description {
  margin: 0;
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--kiosk-text-muted);
  line-height: 1.3;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.menu-product-card__meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

.menu-product-card__calories {
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

.menu-product-card__price-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: auto;
  padding-top: 8px;
}

.menu-product-card__price {
  font-family: var(--kiosk-display-font);
  font-size: 1.6rem;
  font-weight: 900;
  color: var(--kiosk-ember-strong);
  line-height: 1;
}

/* Quick Add FAB */
.menu-product-card__quick-add {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border: none;
  border-radius: 999px;
  background: var(--kiosk-panel-deep);
  color: #ffffff;
  cursor: pointer;
  transition:
    transform 0.16s var(--ease-spring),
    background 0.16s var(--ease-spring),
    box-shadow 0.16s var(--ease-spring);
  box-shadow: 0 8px 18px rgba(16, 63, 60, 0.22);
}

.menu-product-card__quick-add:hover {
  background: var(--kiosk-panel);
  transform: translateY(-1px);
}

.menu-product-card__quick-add:active {
  transform: scale(0.97);
}

.menu-product-card__quick-add:disabled {
  background: rgba(92, 109, 112, 0.3);
  cursor: not-allowed;
  box-shadow: none;
}

/* Customize Link */
.menu-product-card__customize {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 48px;
  margin-top: 4px;
  padding: 10px 14px;
  border: 1px solid rgba(194, 65, 12, 0.18);
  border-radius: 14px;
  background: rgba(255, 140, 66, 0.07);
  color: var(--kiosk-ember-strong);
  font-size: 0.88rem;
  font-weight: 800;
  cursor: pointer;
  text-align: center;
  transition:
    background 0.16s var(--ease-spring),
    border-color 0.16s var(--ease-spring),
    color 0.16s var(--ease-spring),
    transform 0.16s var(--ease-spring);
}

.menu-product-card__customize:hover {
  border-color: rgba(194, 65, 12, 0.32);
  background: rgba(255, 140, 66, 0.12);
  color: var(--kiosk-ember);
}

.menu-product-card__customize:active {
  transform: scale(0.97);
}

/* Featured Variant */
.menu-product-card.is-featured .menu-product-card__image-wrapper {
  aspect-ratio: 16 / 11;
}

.menu-product-card.is-featured .menu-product-card__name {
  font-size: 1.4rem;
}

/* Responsive */
</style>

<style>
html.layout-stack .menu-product-card__name {
  font-size: 1.1rem;
}

html.layout-stack .menu-product-card__price {
  font-size: 1.4rem;
}
</style>
