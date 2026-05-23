<script setup lang="ts">
import type { Product } from 'shared/types/index'
import { formatCurrency } from '~/utils/formatCurrency'
import { computed, ref, watch } from 'vue'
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
const lowStockCount = computed(() => props.product.stock)

const stockLabel = computed(() => {
  if (props.product.stock === 0) return t('menu.soldOut')
  if (props.product.stock <= 5) return t('menu.lowStock', { count: props.product.stock })
  return ''
})

const stockWarning = computed(() => props.product.stock > 0 && props.product.stock <= 5)

const dietaryColorMap: Record<string, string> = {
  vegetarian: '#48bb78',
  vegan: '#38a169',
  'gluten-free': '#ed8936',
  halal: '#1a365d',
  kosher: '#805ad5',
  'low-sodium': '#4299e1',
  'low-sugar': '#9f7aea',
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
    class="product-card"
  >
    <div class="product-image">
      <NuxtImg
        :src="imageSrc"
        :alt="product.name[locale] || product.name.en"
        class="image"
        loading="lazy"
        width="300"
        height="200"
        fit="cover"
        @error="useFallbackImage"
      />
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

    <div class="product-info">
      <h3 class="product-name">{{ product.name[locale] || product.name.en }}</h3>

      <div class="product-price">
        {{ formatCurrency(product.price) }}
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

      <div class="product-actions">
        <el-button
          type="primary"
          size="large"
          :disabled="product.stock === 0"
          @click.stop="emit('addToCart', product)"
        >
          {{ t('menu.addToCart') }}
        </el-button>
        <el-button
          v-if="showQuickAdd && product.stock > 0"
          size="large"
          @click.stop="emit('quickAdd', product)"
        >
          {{ t('menu.quickAdd') }}
        </el-button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.product-card {
  display: flex;
  flex-direction: column;
  min-height: 360px;
  border-radius: 12px;
  overflow: hidden;
  background: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  user-select: none;
  -webkit-user-select: none;
}

.product-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.product-image {
  position: relative;
  height: 180px;
  min-height: 180px;
  overflow: hidden;
  background: #edf2f7;
}

.product-image .image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.badge-motd,
.badge-sold-out,
.badge-low-stock {
  position: absolute;
  top: 8px;
  padding: 2px 10px;
  border-radius: 20px;
  font-size: 0.7rem;
  font-weight: 700;
  color: #fff;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.badge-motd {
  left: 8px;
  background: linear-gradient(135deg, #ed8936, #f6ad55);
}

.badge-sold-out {
  right: 8px;
  background: #e53e3e;
}

.badge-low-stock {
  right: 8px;
  background: #ed8936;
}

.product-info {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
}

.product-name {
  font-size: 0.95rem;
  font-weight: 600;
  color: #2d3748;
  margin: 0;
  line-height: 1.2;
}

.product-price {
  font-size: 1.1rem;
  font-weight: 700;
  color: #1a365d;
}

.dietary-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.dietary-badge {
  font-size: 0.6rem;
  color: #fff;
  padding: 1px 8px;
  border-radius: 10px;
  font-weight: 600;
  text-transform: capitalize;
}

.product-actions {
  display: flex;
  gap: 6px;
  margin-top: auto;
}

.product-actions :deep(.el-button) {
  min-height: 56px;
  flex: 1;
  padding-inline: 12px;
  font-size: 0.9rem;
}
</style>
