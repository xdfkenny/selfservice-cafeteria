<template>
  <el-card
    class="combo-card cursor-pointer transition-all duration-300 hover:shadow-xl"
    shadow="hover"
    :body-style="{ padding: '0' }"
  >
    <div class="relative">
      <NuxtImg
        :src="product.image"
        :alt="product.name"
        class="w-full object-cover bg-gray-100"
        style="height: 180px"
        loading="lazy"
        placeholder
      />

      <div
        class="absolute top-3 right-3 bg-secondary text-white px-4 py-2 rounded-xl text-base font-bold shadow-lg"
      >
        {{ $t('combo') }}
      </div>

      <div
        v-if="product.discountPercent"
        class="absolute bottom-3 left-3 bg-green-500 text-white px-3 py-1 rounded-lg text-sm font-bold shadow-lg"
      >
        -{{ product.discountPercent }}%
      </div>
    </div>

    <div class="p-5 space-y-3">
      <h3 class="text-xl font-bold">{{ product.name }}</h3>

      <div class="space-y-1">
        <div class="flex items-center gap-2">
          <span class="text-gray-400 line-through text-sm">
            <PriceTag :price="product.originalPrice || product.price" size="sm" show-symbol />
          </span>
          <PriceTag
            :price="product.price"
            size="lg"
            :animated="true"
          />
        </div>
      </div>

      <div class="space-y-2">
        <p class="font-bold text-sm text-gray-600">{{ $t('includes') }}:</p>
        <ul class="space-y-1">
          <li
            v-for="comboItem in product.comboItems"
            :key="comboItem.productId"
            class="flex items-center gap-2 text-sm text-gray-600"
          >
            <el-icon class="text-primary"><Check /></el-icon>
            <span>{{ getProductName(comboItem.productId) }} x{{ comboItem.quantity }}</span>
          </li>
        </ul>
      </div>

      <KioskButton
        variant="primary"
        custom-class="w-full mt-2"
        @click="handleAddCombo"
      >
        <span class="flex items-center justify-center gap-2">
          <el-icon><ShoppingCart /></el-icon>
          {{ $t('addCombo') }}
        </span>
      </KioskButton>
    </div>
  </el-card>
</template>

<script setup lang="ts">
import { Check, ShoppingCart } from '@element-plus/icons-vue'
import type { Product } from '~/types'

interface Props {
  product: Product
}

const props = defineProps<Props>()
const cartStore = useCartStore()
const productStore = useProductStore()

function getProductName(productId: string): string {
  const product = productStore.products.find(p => p.id === productId)
  return product?.name || productId
}

function handleAddCombo() {
  if (!props.product.comboItems) return

  for (const comboItem of props.product.comboItems) {
    const product = productStore.products.find(p => p.id === comboItem.productId)
    if (product) {
      cartStore.addToCart(product, comboItem.quantity)
    }
  }

  ElMessage.success(useI18n().t('comboAdded'))
}
</script>

<style scoped>
.combo-card {
  border-radius: 1rem;
  overflow: hidden;
}

.combo-card :deep(.el-card__body) {
  padding: 0;
}
</style>
