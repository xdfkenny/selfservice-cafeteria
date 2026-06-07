<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { CartItem } from 'shared/types/index'
import { formatCurrency } from '~/utils/formatCurrency'
import { useI18n } from '#imports'

const props = withDefaults(defineProps<{
  item: CartItem
  editable?: boolean
  stacked?: boolean
}>(), {
  editable: true,
  stacked: false,
})

const emit = defineEmits<{
  updateQuantity: [item: CartItem, quantity: number]
  remove: [item: CartItem]
}>()

const { t, locale } = useI18n()
const lineTotal = computed(() => props.item.unitPrice * props.item.quantity)
const itemName = computed(() => props.item.name[locale.value] || props.item.name.en)
const imageSrc = ref(props.item.image)

watch(() => props.item.image, (nextImage) => {
  imageSrc.value = nextImage
})

function useFallbackImage() {
  imageSrc.value = '/images/placeholder-product.svg'
}
</script>

<template>
  <div class="cart-item" :class="{ 'cart-item--stacked': stacked }">
    <NuxtImg
      :src="imageSrc"
      :alt="itemName"
      class="item-thumbnail"
      width="64"
      height="64"
      fit="cover"
      loading="lazy"
      @error="useFallbackImage"
    />

    <div class="item-details">
      <div class="item-name">{{ itemName }}</div>
      <div class="item-meta">
        <span class="item-portion">{{ t('product.portions.' + item.portion) }}</span>
        <span v-if="item.customizations.length" class="item-customizations">
          {{ item.customizations.join(', ') }}
        </span>
      </div>
      <div class="item-unit-price">{{ formatCurrency(item.unitPrice) }} / {{ t('product.portions.' + item.portion) }}</div>
    </div>

    <div v-if="editable" class="quantity-stepper">
      <QuantityStepper
        :model-value="item.quantity"
        :min="1"
        :max="99"
        @update:model-value="emit('updateQuantity', item, $event)"
      />
    </div>
    <div v-else class="quantity-readonly">
      x{{ item.quantity }}
    </div>

    <div class="line-total">
      {{ formatCurrency(lineTotal) }}
    </div>

    <button
      v-if="editable"
      class="cart-item__remove"
      :aria-label="t('cart.remove')"
      @click="emit('remove', item)"
    >
      <KioskIcon name="delete" size="sm" tone="danger" />
    </button>
  </div>
</template>

<style scoped>
.cart-item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px;
  border: 1px solid rgba(92, 109, 112, 0.16);
  border-radius: 8px;
  background: rgba(255, 251, 244, 0.98);
  box-shadow: 0 10px 24px rgba(72, 74, 71, 0.08);
}

.item-thumbnail {
  width: 64px;
  height: 64px;
  flex-shrink: 0;
  border-radius: 8px;
  object-fit: cover;
  background: var(--kiosk-surface-soft);
}

.item-details {
  flex: 1;
  min-width: 0;
}

.item-name {
  font-weight: 900;
  font-size: 1rem;
  color: var(--kiosk-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.item-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 4px;
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

.item-unit-price {
  margin-top: 4px;
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--kiosk-text-subtle);
}

.quantity-stepper {
  flex-shrink: 0;
}

.quantity-readonly {
  font-size: 1rem;
  font-weight: 800;
  color: var(--kiosk-text-muted);
}

.line-total {
  min-width: 88px;
  text-align: right;
  font-family: var(--kiosk-display-font);
  font-size: 1.35rem;
  font-weight: 700;
  color: var(--kiosk-accent);
}

.cart-item__remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border: 1px solid rgba(216, 85, 64, 0.2);
  border-radius: 8px;
  background: rgba(213, 0, 0, 0.08);
  cursor: pointer;
}

.cart-item--stacked {
  align-items: flex-start;
  flex-wrap: wrap;
}

.cart-item--stacked .item-details {
  flex-basis: calc(100% - 76px);
}

.cart-item--stacked .item-name {
  white-space: normal;
  overflow: visible;
  text-overflow: clip;
  line-height: 1.15;
}

.cart-item--stacked .quantity-stepper,
.cart-item--stacked .quantity-readonly {
  order: 3;
  flex: 1 1 120px;
}

.cart-item--stacked .line-total {
  order: 4;
  min-width: 0;
  margin-left: auto;
  text-align: right;
}

.cart-item--stacked .cart-item__remove {
  order: 5;
}

:global(html.layout-stack) .cart-item,
:global(html.viewport-compact) .cart-item {
  align-items: flex-start;
  flex-wrap: wrap;
}

:global(html.layout-stack) .item-details,
:global(html.viewport-compact) .item-details {
  flex-basis: calc(100% - 88px);
}

:global(html.layout-stack) .item-name,
:global(html.viewport-compact) .item-name {
  white-space: normal;
  overflow: visible;
  text-overflow: clip;
}

:global(html.layout-stack) .quantity-stepper,
:global(html.viewport-compact) .quantity-stepper {
  order: 3;
  flex: 1 1 auto;
}

:global(html.layout-stack) .line-total,
:global(html.viewport-compact) .line-total {
  order: 4;
  min-width: 0;
  text-align: left;
}

:global(html.layout-stack) .cart-item__remove,
:global(html.viewport-compact) .cart-item__remove {
  order: 5;
}
</style>
