<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Plus, ShoppingCart } from '@element-plus/icons-vue'
import { ALLERGEN_LABELS, DIETARY_LABELS } from 'shared/constants/index'
import type { Product } from 'shared/types/index'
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

const stockLabel = computed(() => {
  if (props.product.stock === 0) return t('menu.soldOut')
  if (props.product.stock <= 5) return t('menu.lowStock', { count: props.product.stock })
  return ''
})

const visibleDietary = computed(() => {
  return props.product.dietary.slice(0, 2).map(code => DIETARY_LABELS[code]?.[locale.value] || DIETARY_LABELS[code]?.en || code)
})

const visibleAllergens = computed(() => {
  return props.product.allergens.slice(0, 2).map(code => ALLERGEN_LABELS[code]?.[locale.value] || ALLERGEN_LABELS[code]?.en || code)
})

watch(() => props.product.image, nextImage => {
  imageSrc.value = nextImage
})

function useFallbackImage() {
  imageSrc.value = '/images/placeholder-product.svg'
}
</script>

<template>
  <div :class="['product-card', { 'product-card--sold-out': product.stock === 0 }]">
    <div class="product-image">
      <NuxtImg
        :src="imageSrc"
        :alt="productName"
        class="image"
        loading="lazy"
        width="300"
        height="200"
        fit="cover"
        @error="useFallbackImage"
      />

      <div class="badge-row">
        <div v-if="product.isMealOfTheDay" class="badge-motd">
          {{ t('menu.mealOfTheDay') }}
        </div>
        <div v-if="showStock && stockLabel" :class="['badge-stock', { 'badge-stock--danger': product.stock === 0 }]">
          {{ stockLabel }}
        </div>
      </div>

      <button
        v-if="showQuickAdd && product.stock > 0"
        class="quick-add"
        :aria-label="t('menu.quickAdd')"
        @click.stop="emit('quickAdd', product)"
      >
        <el-icon :size="24"><Plus /></el-icon>
      </button>
    </div>

    <div class="product-info">
      <div class="product-pricing">
        <div class="product-copy">
          <h3 class="product-name">{{ productName }}</h3>
          <p class="product-description">{{ productDescription }}</p>
        </div>
        <div class="product-price">{{ formatCurrency(product.price) }}</div>
      </div>

      <div v-if="visibleDietary.length || visibleAllergens.length" class="product-indicators">
        <span
          v-for="dietary in visibleDietary"
          :key="dietary"
          class="indicator-chip indicator-chip--dietary"
        >
          {{ dietary }}
        </span>
        <span
          v-for="allergen in visibleAllergens"
          :key="allergen"
          class="indicator-chip indicator-chip--allergen"
        >
          {{ allergen }}
        </span>
      </div>

      <el-button
        class="product-add-btn"
        type="primary"
        size="large"
        :icon="ShoppingCart"
        :disabled="product.stock === 0"
        @click.stop="emit('addToCart', product)"
      >
        {{ t('menu.addToCart') }}
      </el-button>
    </div>
  </div>
</template>

<style scoped>
.product-card {
  display: flex;
  flex-direction: column;
  min-height: 392px;
  border-radius: 16px;
  overflow: hidden;
  background: var(--kiosk-surface-strong);
  border: 1px solid rgba(216, 226, 238, 0.9);
  box-shadow: var(--kiosk-shadow-soft);
  transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
  user-select: none;
  -webkit-user-select: none;
}

.product-card:hover {
  transform: translateY(-2px);
  border-color: rgba(22, 119, 255, 0.2);
  box-shadow: 0 18px 42px rgba(15, 23, 42, 0.1);
}

.product-card--sold-out {
  opacity: 0.72;
}

.product-image {
  position: relative;
  height: 174px;
  min-height: 174px;
  overflow: hidden;
  background: var(--kiosk-surface-soft);
}

.product-image .image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.badge-row {
  position: absolute;
  top: 10px;
  left: 10px;
  right: 58px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.badge-motd,
.badge-stock {
  padding: 5px 10px;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 800;
  color: #fff;
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.16);
}

.badge-motd {
  background: var(--kiosk-warning);
}

.badge-stock {
  background: var(--kiosk-success);
}

.badge-stock--danger {
  background: var(--kiosk-danger);
}

.quick-add {
  position: absolute;
  top: 10px;
  right: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border: 1px solid rgba(255, 255, 255, 0.75);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.94);
  color: var(--kiosk-primary);
  cursor: pointer;
  box-shadow: 0 10px 22px rgba(15, 23, 42, 0.16);
}

.quick-add:active {
  transform: scale(0.94);
}

.product-info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
}

.product-pricing {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.product-copy {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.product-name {
  margin: 0;
  font-size: 1rem;
  font-weight: 900;
  color: var(--kiosk-text);
  line-height: 1.25;
}

.product-description {
  display: -webkit-box;
  min-height: 2.5em;
  margin: 0;
  overflow: hidden;
  color: var(--kiosk-text-muted);
  font-size: 0.76rem;
  line-height: 1.25;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.product-price {
  flex-shrink: 0;
  font-size: 1.55rem;
  font-weight: 900;
  color: var(--kiosk-primary-strong);
  line-height: 1;
}

.product-indicators {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.indicator-chip {
  display: inline-flex;
  align-items: center;
  min-height: 26px;
  padding: 0 8px;
  border-radius: 999px;
  font-size: 0.68rem;
  font-weight: 800;
}

.indicator-chip--dietary {
  background: rgba(7, 193, 96, 0.1);
  color: var(--kiosk-success);
}

.indicator-chip--allergen {
  background: rgba(217, 54, 62, 0.08);
  color: var(--kiosk-danger);
}

.product-add-btn {
  margin-top: auto;
  width: 100%;
}

.product-add-btn :deep(.el-button) {
  width: 100%;
}

.product-info :deep(.el-button) {
  min-height: 54px;
  width: 100%;
  font-size: 0.95rem;
  font-weight: 900;
}

:global(html.viewport-phone) .product-card {
  min-height: 360px;
}

:global(html.viewport-phone) .product-image {
  height: 150px;
  min-height: 150px;
}

:global(html.viewport-phone) .product-pricing {
  flex-direction: column;
}
</style>
