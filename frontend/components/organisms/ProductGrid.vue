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

    <div v-else class="product-grid-empty">
      <div class="product-grid-empty__badge">
        <KioskIcon name="search_off" size="xl" tone="steel" />
      </div>
      <h3 class="product-grid-empty__title">{{ t('menu.search.noResults') }}</h3>
      <p class="product-grid-empty__hint">{{ t('menu.search.tryDifferent') }}</p>
    </div>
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

.product-grid-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  min-height: 360px;
  padding: 72px 24px;
  text-align: center;
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 28px;
  background: linear-gradient(180deg, rgba(255, 251, 244, 0.98) 0%, rgba(243, 235, 224, 0.92) 100%);
  box-shadow: var(--kiosk-shadow-soft);
}

.product-grid-empty__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 92px;
  height: 92px;
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.82);
  box-shadow: inset 0 0 0 1px rgba(209, 197, 180, 0.8);
}

.product-grid-empty__title {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.8rem;
  text-transform: uppercase;
  line-height: 0.98;
  color: var(--kiosk-text);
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
