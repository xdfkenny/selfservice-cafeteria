<script setup lang="ts">
import type { Product } from 'shared/types/index'
import { Goods } from '@element-plus/icons-vue'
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

    <div v-else class="product-grid-empty">
      <el-icon :size="64" color="var(--kiosk-text-muted)"><Goods /></el-icon>
      <p class="empty-title">{{ t('menu.search.noResults') }}</p>
      <p class="empty-hint">{{ t('menu.search.tryDifferent') }}</p>
    </div>
  </div>
</template>

<style scoped>
.product-grid-wrapper {
  flex: 1;
  overflow-y: auto;
  padding: 2px 0 118px;
}

.product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 16px;
  align-items: stretch;
}

@media (min-width: 1200px) {
  .product-grid {
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    gap: 18px;
  }
}

.product-grid-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 20px;
  text-align: center;
  gap: 12px;
  min-height: 360px;
  background: var(--kiosk-surface);
  border: 1px solid var(--kiosk-border);
  border-radius: var(--kiosk-radius-md);
  box-shadow: var(--kiosk-shadow-soft);
}

.empty-title {
  font-size: 1.2rem;
  font-weight: 600;
  color: var(--kiosk-text);
  margin: 0;
}

.empty-hint {
  font-size: 0.95rem;
  color: var(--kiosk-text-muted);
  margin: 0;
}
</style>
