<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ALLERGEN_LABELS, CATEGORY_LABELS } from 'shared/constants/index'
import type { Product } from 'shared/types/index'
import {
  ALLERGEN_PRESENTATION,
  CATEGORY_PRESENTATION,
  DIETARY_PRESENTATION,
} from '~/constants/kioskPresentation'
import { formatCurrency } from '~/utils/formatCurrency'
import { useI18n } from '#imports'

const props = withDefaults(defineProps<{
  product: Product
  showQuickAdd?: boolean
  showStock?: boolean
}>(), {
  showQuickAdd: true,
  showStock: true,
})

const emit = defineEmits<{
  addToCart: [product: Product]
  quickAdd: [product: Product]
}>()

const { t, locale } = useI18n()

const imageSrc = ref(props.product.image)

const productName = computed(() => props.product.name[locale.value] || props.product.name.en)
const productDescription = computed(() => props.product.description[locale.value] || props.product.description.en)
const categoryLabel = computed(() => CATEGORY_LABELS[props.product.category]?.[locale.value] || props.product.category)
const categoryPresentation = computed(() => CATEGORY_PRESENTATION[props.product.category] || CATEGORY_PRESENTATION.all)

const stockLabel = computed(() => {
  if (props.product.stock === 0) return t('menu.soldOut')
  if (props.product.stock <= 5) return t('menu.lowStock', { count: props.product.stock })
  return ''
})

const visibleDietary = computed(() => {
  return props.product.dietary.slice(0, 2).map((code) => ({
    code,
    label: t(`menu.filters.${normalizeDietaryKey(code)}`),
    presentation: DIETARY_PRESENTATION[code] || DIETARY_PRESENTATION[normalizeDietaryKey(code)],
  }))
})

const visibleAllergens = computed(() => {
  return props.product.allergens.slice(0, 2).map((code) => ({
    code,
    label: ALLERGEN_LABELS[code]?.[locale.value] || ALLERGEN_LABELS[code]?.en || code,
    presentation: ALLERGEN_PRESENTATION[code],
  }))
})

watch(() => props.product.image, (nextImage) => {
  imageSrc.value = nextImage
})

function normalizeDietaryKey(code: string) {
  return code.replace(/-([a-z])/g, (_, value: string) => value.toUpperCase())
}

function useFallbackImage() {
  imageSrc.value = '/images/placeholder-product.svg'
}
</script>

<template>
  <article
    class="product-card"
    :class="{ 'product-card--sold-out': product.stock === 0 }"
    :style="{
      '--product-accent': categoryPresentation.accent,
      '--product-panel': categoryPresentation.panel,
    }"
  >
    <div class="product-card__poster-band">
      <span class="product-card__category">
        <KioskIcon
          :name="categoryPresentation.icon"
          size="sm"
          :tone="categoryPresentation.tone"
          :filled="Boolean(categoryPresentation.filled)"
        />
        {{ categoryLabel }}
      </span>
      <span v-if="product.isMealOfTheDay" class="product-card__feature">
        <KioskIcon name="bolt" size="sm" tone="lime" :filled="true" />
        {{ t('menu.mealOfTheDay') }}
      </span>
    </div>

    <div class="product-card__image-frame">
      <NuxtImg
        :src="imageSrc"
        :alt="productName"
        class="product-card__image"
        loading="lazy"
        width="320"
        height="220"
        fit="cover"
        @error="useFallbackImage"
      />

      <div class="product-card__floating-chips">
        <span v-if="showStock && stockLabel" :class="['product-card__stock', { 'product-card__stock--danger': product.stock === 0 }]">
          {{ stockLabel }}
        </span>
      </div>

      <KioskButton
        v-if="showQuickAdd && product.stock > 0"
        class="product-card__quick-add"
        variant="secondary"
        size="small"
        icon="add"
        icon-only
        :aria-label="t('menu.quickAdd')"
        @click.stop="emit('quickAdd', product)"
      />
    </div>

    <div class="product-card__body">
      <div class="product-card__heading-row">
        <div class="product-card__copy">
          <h3 class="product-card__name">{{ productName }}</h3>
          <p class="product-card__description">{{ productDescription }}</p>
        </div>
        <div class="product-card__price-block">
          <span class="product-card__price-label">{{ t('receipt.total') }}</span>
          <strong class="product-card__price">{{ formatCurrency(product.price) }}</strong>
        </div>
      </div>

      <div v-if="visibleDietary.length || visibleAllergens.length" class="product-card__meta-row">
        <span
          v-for="item in visibleDietary"
          :key="item.code"
          class="product-card__meta-chip product-card__meta-chip--dietary"
        >
          <KioskIcon
            v-if="item.presentation"
            :name="item.presentation.icon"
            size="xs"
            :tone="item.presentation.tone as any"
            :filled="Boolean(item.presentation.filled)"
          />
          {{ item.label }}
        </span>
        <span
          v-for="item in visibleAllergens"
          :key="item.code"
          class="product-card__meta-chip product-card__meta-chip--allergen"
        >
          <KioskIcon
            v-if="item.presentation"
            :name="item.presentation.icon"
            size="xs"
            :tone="item.presentation.tone as any"
          />
          {{ item.label }}
        </span>
      </div>

      <div class="product-card__footer">
        <div class="product-card__prep">
          <KioskIcon name="schedule" size="sm" tone="steel" :filled="true" />
          <span>{{ product.preparationTimeMinutes }} min</span>
        </div>

        <KioskButton
          variant="primary"
          size="large"
          icon="shopping_cart"
          :disabled="product.stock === 0"
          @click.stop="emit('addToCart', product)"
        >
          {{ t('menu.addToCart') }}
        </KioskButton>
      </div>
    </div>
  </article>
</template>

<style scoped>
.product-card {
  display: flex;
  flex-direction: column;
  min-height: 430px;
  overflow: hidden;
  border-radius: 28px;
  background: rgba(255, 251, 244, 0.98);
  box-shadow:
    0 0 0 1px rgba(209, 197, 180, 0.92),
    var(--kiosk-shadow-soft);
  transition:
    transform var(--duration-slow) var(--ease-spring),
    box-shadow var(--duration-slow) var(--ease-spring);
}

.product-card:hover {
  transform: translateY(-4px);
  box-shadow:
    0 0 0 1px color-mix(in srgb, var(--product-accent) 38%, white),
    var(--kiosk-shadow-hover);
}

.product-card--sold-out {
  opacity: 0.72;
}

.product-card__poster-band {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 14px 16px;
  background: var(--product-panel);
  border-bottom: 1px solid rgba(209, 197, 180, 0.72);
}

.product-card__category,
.product-card__feature {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 34px;
  padding: 0 12px;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.product-card__category {
  background: rgba(255, 255, 255, 0.74);
  color: var(--kiosk-text);
  transition: background var(--duration-fast) var(--ease-spring), color var(--duration-fast) var(--ease-spring);
}

.product-card__feature {
  background: rgba(23, 21, 17, 0.9);
  color: #fbf7ee;
  transition: background var(--duration-fast) var(--ease-spring), color var(--duration-fast) var(--ease-spring);
}

.product-card__image-frame {
  position: relative;
  height: 210px;
  overflow: hidden;
  background: var(--product-panel);
}

.product-card__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform var(--duration-slow) var(--ease-spring);
}

.product-card:hover .product-card__image {
  transform: scale(1.05);
}

.product-card__floating-chips {
  position: absolute;
  left: 16px;
  bottom: 16px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.product-card__stock {
  display: inline-flex;
  align-items: center;
  min-height: 36px;
  padding: 0 12px;
  border-radius: 999px;
  background: rgba(255, 250, 244, 0.92);
  color: var(--kiosk-success);
  font-size: 0.78rem;
  font-weight: 900;
  box-shadow: 0 10px 18px rgba(24, 23, 19, 0.12);
}

.product-card__stock--danger {
  color: var(--kiosk-danger);
}

.product-card__quick-add {
  position: absolute;
  top: 14px;
  right: 14px;
  transition: transform var(--duration-fast) var(--ease-spring), box-shadow var(--duration-fast) var(--ease-spring);
}

.product-card__quick-add:hover {
  transform: scale(1.08);
}

.product-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 14px;
  padding: 18px;
}

.product-card__heading-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 14px;
  align-items: start;
}

.product-card__copy {
  min-width: 0;
}

.product-card__name {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.48rem;
  line-height: 0.95;
  letter-spacing: 0.01em;
  text-transform: uppercase;
  color: var(--kiosk-text);
}

.product-card__description {
  display: -webkit-box;
  margin: 10px 0 0;
  overflow: hidden;
  color: var(--kiosk-text-muted);
  font-size: 0.86rem;
  line-height: 1.45;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
}

.product-card__price-block {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.product-card__price-label {
  font-size: 0.68rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--kiosk-text-subtle);
}

.product-card__price {
  font-family: var(--kiosk-display-font);
  font-size: 2.05rem;
  line-height: 0.92;
  color: var(--kiosk-accent);
}

.product-card__meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.product-card__meta-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid rgba(209, 197, 180, 0.86);
  font-size: 0.72rem;
  font-weight: 800;
}

.product-card__meta-chip--dietary {
  background: rgba(45, 159, 99, 0.08);
  color: var(--kiosk-text);
}

.product-card__meta-chip--allergen {
  background: rgba(216, 85, 64, 0.08);
  color: var(--kiosk-text);
}

.product-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: auto;
}

.product-card__footer :deep(.el-button) {
  transition: transform var(--duration-normal) var(--ease-spring), box-shadow var(--duration-normal) var(--ease-spring), background var(--duration-normal) var(--ease-spring);
}

.product-card__prep {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.82rem;
  font-weight: 800;
  color: var(--kiosk-text-muted);
}

</style>

<style>
html.viewport-phone .product-card,
html.viewport-compact .product-card {
  min-height: 404px;
}

html.viewport-phone .product-card__heading-row,
html.viewport-compact .product-card__heading-row,
html.layout-stack .product-card__heading-row,
html.layout-stack .product-card__footer {
  grid-template-columns: 1fr;
  align-items: stretch;
}

html.layout-stack .product-card__price-block,
html.viewport-phone .product-card__price-block,
html.viewport-compact .product-card__price-block {
  align-items: flex-start;
}

html.layout-stack .product-card__footer .kiosk-btn-wrapper,
html.viewport-phone .product-card__footer .kiosk-btn-wrapper,
html.viewport-compact .product-card__footer .kiosk-btn-wrapper {
  width: 100%;
}
</style>
