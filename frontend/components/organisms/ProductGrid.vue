<script setup lang="ts">
import type { Product } from 'shared/types/index'
import { computed } from 'vue'
import { useI18n } from '#imports'

const props = defineProps<{
  products: Product[]
}>()

const emit = defineEmits<{
  addToCart: [product: Product]
  quickAdd: [product: Product]
}>()

const { t } = useI18n()
const hasProducts = computed(() => props.products.length > 0)
</script>

<template>
  <div class="product-grid-wrapper">
    <div v-if="hasProducts" class="product-grid">
      <ProductCard
        v-for="product in products"
        :key="product.id"
        :product="product"
        @add-to-cart="emit('addToCart', $event)"
        @quick-add="emit('quickAdd', $event)"
      />
    </div>

    <el-empty v-else :description="t('menu.search.noResults')" :image-size="120">
      <p class="product-grid-empty__hint">{{ t('menu.search.tryDifferent') }}</p>
    </el-empty>
  </div>
</template>

<style scoped>
.product-grid-wrapper {
  flex: 1;
  overflow-y: auto;
  padding: 2px 0 calc(18px + var(--kiosk-safe-bottom));
}

.product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(278px, 1fr));
  gap: 18px;
  align-items: stretch;
}

.product-grid-empty__hint {
  margin: 0;
  max-width: 28rem;
  font-size: 0.96rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

:global(html.viewport-desktop) .product-grid {
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
}

:global(html.viewport-tablet-portrait) .product-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

:global(html.layout-stack) .product-grid-wrapper {
  padding-bottom: calc(118px + var(--kiosk-safe-bottom));
}

:global(html.viewport-phone) .product-grid,
:global(html.viewport-compact) .product-grid {
  grid-template-columns: 1fr;
}
</style>
