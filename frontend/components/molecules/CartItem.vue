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
  padding: 12px 0;
  border-bottom: 1px solid #edf2f7;
}

.cart-item:last-child {
  border-bottom: none;
}

.item-thumbnail {
  border-radius: 8px;
  width: 64px;
  height: 64px;
  object-fit: cover;
  flex-shrink: 0;
}

.item-details {
  flex: 1;
  min-width: 0;
}

.item-name {
  font-weight: 600;
  font-size: 0.95rem;
  color: #2d3748;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.item-meta {
  display: flex;
  gap: 8px;
  font-size: 0.8rem;
  color: #718096;
  margin-top: 2px;
}

.item-customizations {
  color: #a0aec0;
}

.item-unit-price {
  font-size: 0.75rem;
  color: #a0aec0;
  margin-top: 2px;
}

.quantity-stepper {
  display: flex;
  align-items: center;
  gap: 8px;
}

.quantity-stepper :deep(.el-button),
.cart-item > :deep(.el-button) {
  min-width: 48px;
  min-height: 48px;
}

.quantity-value {
  font-size: 1rem;
  font-weight: 700;
  min-width: 24px;
  text-align: center;
  color: #2d3748;
}

.quantity-readonly {
  font-size: 1rem;
  font-weight: 600;
  color: #4a5568;
}

.line-total {
  font-size: 1rem;
  font-weight: 700;
  color: #1a365d;
  min-width: 80px;
  text-align: right;
}
</style>
