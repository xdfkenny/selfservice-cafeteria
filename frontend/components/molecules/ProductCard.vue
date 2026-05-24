<script setup lang="ts">
import type { Product } from 'shared/types/index'
import { formatCurrency } from '~/utils/formatCurrency'
import { computed, ref, watch } from 'vue'
import { Plus, ShoppingCart } from '@element-plus/icons-vue'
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

const stockWarning = computed(() => props.product.stock > 0 && props.product.stock <= 5)

const dietaryColorMap: Record<string, string> = {
  vegetarian: '#07c160',
  vegan: '#04924a',
  'gluten-free': '#fa8c16',
  halal: '#1677ff',
  kosher: '#7c3aed',
  'low-sodium': '#13c2c2',
  'low-sugar': '#722ed1',
  'low-fat': '#52c41a',
}

watch(() => props.product.image, (nextImage) => {
  imageSrc.value = nextImage
})

function useFallbackImage() {
  imageSrc.value = '/images/placeholder-product.svg'
}
</script>

<template>
  <div
    :class="['product-card', { 'product-card--sold-out': product.stock === 0 }]"
  >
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
        <div v-if="showStock && product.stock === 0" class="badge-sold-out">
          {{ t('menu.soldOut') }}
        </div>
        <div v-if="showStock && stockWarning" class="badge-low-stock">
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
      <div class="product-copy">
        <h3 class="product-name">{{ productName }}</h3>
        <p class="product-description">{{ productDescription }}</p>
      </div>

      <div v-if="product.dietary.length" class="dietary-badges">
        <span
          v-for="diet in product.dietary"
          :key="diet"
          :style="{ backgroundColor: dietaryColorMap[diet] || '#a0aec0' }"
          class="dietary-badge"
        >
          {{ diet.replace('-', ' ') }}
        </span>
      </div>

      <div class="product-footer">
        <div class="product-price">
          {{ formatCurrency(product.price) }}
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
  </div>
</template>

<style scoped>
.product-card {
  display: flex;
  flex-direction: column;
  min-height: 388px;
  border-radius: 18px;
  overflow: hidden;
  background: var(--kiosk-surface-strong);
  border: 1px solid rgba(216, 226, 238, 0.9);
  box-shadow: var(--kiosk-shadow-soft);
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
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
.badge-sold-out,
.badge-low-stock {
  padding: 5px 10px;
  border-radius: 999px;
  font-size: 0.7rem;
  font-weight: 700;
  color: #fff;
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.16);
}

.badge-motd {
  background: linear-gradient(135deg, #fa8c16, #ffbd65);
}

.badge-sold-out {
  background: var(--kiosk-danger);
}

.badge-low-stock {
  background: var(--kiosk-warning);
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
  background: rgba(255, 255, 255, 0.92);
  color: var(--kiosk-primary);
  cursor: pointer;
  box-shadow: 0 10px 22px rgba(15, 23, 42, 0.16);
  transition: transform 0.15s ease, background 0.2s ease;
}

.quick-add:hover,
.quick-add:focus-visible {
  background: #fff;
}

.quick-add:active {
  transform: scale(0.94);
}

.product-info {
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1;
}

.product-copy {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.product-name {
  font-size: 1rem;
  font-weight: 800;
  color: var(--kiosk-text);
  margin: 0;
  line-height: 1.25;
}

.product-description {
  display: -webkit-box;
  min-height: 2.4em;
  margin: 0;
  overflow: hidden;
  color: var(--kiosk-text-muted);
  font-size: 0.78rem;
  line-height: 1.2;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.product-price {
  font-size: 1.18rem;
  font-weight: 900;
  color: var(--kiosk-primary-strong);
  white-space: nowrap;
}

.dietary-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.dietary-badge {
  font-size: 0.6rem;
  color: #fff;
  padding: 3px 8px;
  border-radius: 999px;
  font-weight: 700;
  text-transform: capitalize;
}

.product-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: auto;
  padding-top: 2px;
}

.product-footer :deep(.el-button) {
  min-height: 52px;
  min-width: 116px;
  padding-inline: 16px;
  font-size: 0.9rem;
  font-weight: 800;
}

@media (max-width: 520px) {
  .product-card {
    min-height: 360px;
  }

  .product-image {
    height: 150px;
    min-height: 150px;
  }

  .product-footer {
    align-items: stretch;
    flex-direction: column;
  }

  .product-footer :deep(.el-button) {
    width: 100%;
  }
}
</style>
