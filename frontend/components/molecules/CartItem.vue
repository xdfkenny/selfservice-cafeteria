<script setup lang="ts">
import type { CartItem } from 'shared/types/index'
import { formatCurrency } from '~/utils/formatCurrency'
import { Minus, Plus, Delete } from '@element-plus/icons-vue'
import { computed, ref, watch } from 'vue'
import { useI18n } from '#imports'

const props = withDefaults(defineProps<{
  item: CartItem
  editable?: boolean
}>(), {
  editable: true,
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
  <div class="cart-item">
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
      <el-button
        :icon="Minus"
        size="small"
        circle
        :disabled="item.quantity <= 1"
        @click="emit('updateQuantity', item, item.quantity - 1)"
      />
      <span class="quantity-value">{{ item.quantity }}</span>
      <el-button
        :icon="Plus"
        size="small"
        circle
        @click="emit('updateQuantity', item, item.quantity + 1)"
      />
    </div>
    <div v-else class="quantity-readonly">
      x{{ item.quantity }}
    </div>

    <div class="line-total">
      {{ formatCurrency(lineTotal) }}
    </div>

    <el-button
      v-if="editable"
      :icon="Delete"
      size="small"
      text
      type="danger"
      @click="emit('remove', item)"
    />
  </div>
</template>

<style scoped>
.cart-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: var(--kiosk-radius-md);
  background: var(--kiosk-surface-strong);
  box-shadow: var(--kiosk-shadow-soft);
}

.cart-item:last-child {
  border-bottom: 1px solid rgba(216, 226, 238, 0.9);
}

.item-thumbnail {
  border-radius: 12px;
  width: 64px;
  height: 64px;
  object-fit: cover;
  flex-shrink: 0;
  background: var(--kiosk-surface-soft);
}

.item-details {
  flex: 1;
  min-width: 0;
}

.item-name {
  font-weight: 900;
  font-size: 0.95rem;
  color: var(--kiosk-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.item-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 0.8rem;
  color: var(--kiosk-text-muted);
  margin-top: 4px;
  font-weight: 700;
}

.item-customizations {
  color: var(--kiosk-text-muted);
}

.item-unit-price {
  font-size: 0.75rem;
  color: var(--kiosk-text-muted);
  margin-top: 4px;
  font-weight: 700;
}

.quantity-stepper {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px;
  border: 1px solid var(--kiosk-border);
  border-radius: 999px;
  background: var(--kiosk-surface-soft);
}

.quantity-stepper :deep(.el-button),
.cart-item > :deep(.el-button) {
  min-width: 48px;
  min-height: 48px;
}

.quantity-stepper :deep(.el-button) {
  background: var(--kiosk-surface-strong);
  border-color: var(--kiosk-border);
}

.quantity-value {
  font-size: 1rem;
  font-weight: 900;
  min-width: 28px;
  text-align: center;
  color: var(--kiosk-text);
}

.quantity-readonly {
  font-size: 1rem;
  font-weight: 800;
  color: var(--kiosk-text-muted);
}

.line-total {
  font-size: 1rem;
  font-weight: 900;
  color: var(--kiosk-primary-strong);
  min-width: 80px;
  text-align: right;
}

:global(html.layout-stack) .cart-item {
  align-items: flex-start;
  flex-wrap: wrap;
}

:global(html.layout-stack) .item-details {
  flex-basis: calc(100% - 88px);
}

:global(html.layout-stack) .item-name,
:global(html.viewport-compact) .item-name {
  white-space: normal;
  overflow: visible;
  text-overflow: clip;
}

:global(html.layout-stack) .quantity-stepper {
  order: 3;
  flex: 1 1 auto;
  justify-content: center;
}

:global(html.layout-stack) .line-total {
  order: 4;
  flex: 0 0 auto;
  min-width: 0;
  min-height: 56px;
  display: flex;
  align-items: center;
  justify-content: flex-start;
}

:global(html.layout-stack) .cart-item > :deep(.el-button) {
  order: 5;
}

:global(html.viewport-compact) .cart-item {
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 10px;
}

:global(html.viewport-compact) .item-thumbnail {
  width: 56px;
  height: 56px;
}

:global(html.viewport-compact) .item-details {
  flex-basis: calc(100% - 78px);
}

:global(html.viewport-compact) .quantity-stepper {
  order: 3;
  flex: 1 1 100%;
  justify-content: center;
}

:global(html.viewport-compact) .line-total {
  order: 4;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 48px;
  display: flex;
  align-items: center;
  justify-content: flex-start;
}

:global(html.viewport-compact) .cart-item > :deep(.el-button) {
  order: 5;
}
</style>
