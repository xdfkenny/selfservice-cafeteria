<template>
  <el-card
    class="product-card cursor-pointer transition-all duration-300 hover:shadow-xl"
    :class="[
      { 'opacity-60 grayscale': !product.isAvailable || product.stock === 0 },
      customClass
    ]"
    shadow="hover"
    :body-style="{ padding: '0' }"
    @click="handleCardClick"
  >
    <div class="relative">
      <NuxtImg
        :src="product.image"
        :alt="product.name"
        class="w-full object-cover bg-gray-100"
        :style="{ height: imageHeight }"
        loading="lazy"
        placeholder
      />

      <div class="absolute top-3 left-3 flex flex-col gap-2"
      >
        <div
          v-if="product.isDailySpecial"
          class="bg-secondary text-white px-4 py-2 rounded-xl text-base font-bold shadow-lg"
        >
          {{ $t('dailySpecial') }}
        </div>
        <div
          v-if="hasPreOrder"
          class="bg-purple-500 text-white px-4 py-2 rounded-xl text-base font-bold shadow-lg"
        >
          {{ $t('preOrdered') }}
        </div>
      </div>

      <div
        v-if="product.stock === 0"
        class="absolute top-3 right-3 bg-danger text-white px-4 py-2 rounded-xl text-base font-bold shadow-lg"
      >
        {{ $t('soldOut') }}
      </div>
      <div
        v-else-if="product.stock <= 5"
        class="absolute top-3 right-3 bg-danger/90 text-white px-4 py-2 rounded-xl text-base font-bold shadow-lg"
      >
        {{ $t('onlyLeft', { count: product.stock }) }}
      </div>

      <div
        v-if="product.discountPercent"
        class="absolute bottom-3 left-3 bg-green-500 text-white px-3 py-1 rounded-lg text-sm font-bold shadow-lg"
      >
        -{{ product.discountPercent }}%
      </div>
    </div>

    <div class="p-5 space-y-3">
      <h3 class="text-xl font-bold line-clamp-2">{{ product.name }}</h3>

      <div class="flex flex-wrap gap-2">
        <DietaryBadge
          v-for="tag in visibleTags"
          :key="tag"
          :tag="tag"
          size="default"
        />
        <el-tag
          v-if="product.dietaryTags.length > maxVisibleTags"
          size="small"
          class="text-sm"
        >
          +{{ product.dietaryTags.length - maxVisibleTags }}
        </el-tag>
      </div>

      <AllergenAlert
        v-if="showAllergens && product.allergens.length > 0"
        :allergens="product.allergens"
        class="text-sm"
      />

      <div class="flex items-center justify-between pt-2">
        <PriceTag
          :price="discountedPrice"
          size="lg"
          :animated="true"
        />

        <KioskButton
          v-if="product.stock > 0"
          variant="primary"
          custom-class="px-6"
          @click.stop="handleAddToCart"
        >
          <el-icon class="text-xl"><Plus /></el-icon>
        </KioskButton>
      </div>

      <div class="flex items-center gap-2 text-sm text-gray-500">
        <el-icon><Food /></el-icon>
        <span>{{ product.nutrition.calories }} {{ $t('calories') }}</span>
      </div>
    </div>
  </el-card>
</template>

<script setup lang="ts">
import { Plus, Food } from '@element-plus/icons-vue'
import type { Product } from '../../../shared/types'

interface Props {
  product: Product
  showAllergens?: boolean
  maxVisibleTags?: number
  imageHeight?: string
  customClass?: string
}

const props = withDefaults(defineProps<Props>(), {
  showAllergens: true,
  maxVisibleTags: 3,
  imageHeight: '200px',
  customClass: ''
})

const emit = defineEmits<{
  click: [product: Product]
  addToCart: [product: Product]
}>()

const cartStore = useCartStore()
const preOrderStore = usePreOrder()

const hasPreOrder = computed(() =>
  preOrderStore.isProductInPreOrder(props.product.id)
)

const visibleTags = computed(() =>
  props.product.dietaryTags.slice(0, props.maxVisibleTags)
)

const discountedPrice = computed(() => {
  if (props.product.discountPercent) {
    return Math.round(props.product.price * (1 - props.product.discountPercent / 100))
  }
  return props.product.price
})

function handleCardClick() {
  emit('click', props.product)
}

function handleAddToCart() {
  cartStore.addToCart(props.product)
  emit('addToCart', props.product)
}
</script>

<style scoped>
.product-card :deep(.el-card__body) {
  padding: 0;
}

.product-card {
  border-radius: 1rem;
  overflow: hidden;
}

.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
