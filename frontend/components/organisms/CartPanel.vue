<script setup lang="ts">
import { computed } from 'vue'
import { ShoppingCart } from '@element-plus/icons-vue'
import { useMediaQuery } from '@vueuse/core'
import { formatCurrency } from '~/utils/formatCurrency'
import { useI18n, useCartStore } from '#imports'

const props = withDefaults(defineProps<{
  visible: boolean
}>(), {
  visible: false,
})

const emit = defineEmits<{
  close: []
  checkout: []
  addMore: []
}>()

const { t } = useI18n()

const isMobile = useMediaQuery('(max-width: 768px)')

const cartStore = useCartStore()

const items = computed(() => cartStore.items)
const isEmpty = computed(() => items.value.length === 0)

const subtotal = computed(() => cartStore.subtotal)
const discounts = computed(() => cartStore.discounts)
const tax = computed(() => 0)
const total = computed(() => cartStore.total)
const totalCalories = computed(() => cartStore.totalCalories)
const totalProtein = computed(() => cartStore.totalProtein)
const totalCarbs = computed(() => cartStore.totalCarbs)
const totalFat = computed(() => cartStore.totalFat)

const dailyCalorieMax = 2000
const dailyProteinMax = 50
const dailyCarbsMax = 300
const dailyFatMax = 65
</script>

<template>
  <el-drawer
    :model-value="visible"
    direction="rtl"
    :size="isMobile ? '100%' : '60%'"
    :title="t('cart.title')"
    :with-header="true"
    @close="emit('close')"
    class="cart-drawer"
  >
    <div v-if="isEmpty" class="cart-empty">
      <el-icon :size="64" color="#cbd5e0"><ShoppingCart /></el-icon>
      <p class="empty-text">{{ t('cart.empty') }}</p>
      <el-button type="primary" size="large" @click="emit('addMore')">
        {{ t('cart.browseMenu') }}
      </el-button>
    </div>

    <template v-else>
      <div class="cart-items">
        <CartItem
          v-for="(item, index) in items"
          :key="`${item.productId}-${index}`"
          :item="item"
          editable
          @update-quantity="(item: any, qty: number) => cartStore.updateQuantity(item.productId, qty)"
          @remove="(item: any) => cartStore.removeItem(item.productId)"
        />
      </div>

      <el-divider />

      <div class="nutrition-summary">
        <h3 class="section-title">{{ t('cart.nutritionSummary') }}</h3>
        <NutritionalRow
          :label="t('product.nutrition.calories')"
          :value="totalCalories"
          :max="dailyCalorieMax"
          unit="cal"
          color="#ed8936"
        />
        <NutritionalRow
          :label="t('product.nutrition.protein')"
          :value="totalProtein"
          :max="dailyProteinMax"
          color="#48bb78"
        />
        <NutritionalRow
          :label="t('product.nutrition.carbs')"
          :value="totalCarbs"
          :max="dailyCarbsMax"
          color="#4299e1"
        />
        <NutritionalRow
          :label="t('product.nutrition.fat')"
          :value="totalFat"
          :max="dailyFatMax"
          color="#ed8936"
        />
      </div>

      <el-divider />

      <div class="order-summary">
        <div class="summary-row">
          <span>{{ t('cart.subtotal') }}</span>
          <span>{{ formatCurrency(subtotal) }}</span>
        </div>
        <div
          v-for="discount in discounts"
          :key="discount.label"
          class="summary-row summary-discount"
        >
          <span>{{ discount.label }}</span>
          <span>-{{ formatCurrency(discount.amount) }}</span>
        </div>
        <div class="summary-row">
          <span>{{ t('cart.tax') }}</span>
          <span>{{ formatCurrency(tax) }}</span>
        </div>
        <el-divider />
        <div class="summary-row summary-total">
          <span>{{ t('cart.total') }}</span>
          <span>{{ formatCurrency(total) }}</span>
        </div>
      </div>

      <div class="cart-actions">
        <el-button size="large" class="action-btn" @click="emit('addMore')">
          {{ t('cart.addMore') }}
        </el-button>
        <el-button type="primary" size="large" class="action-btn action-btn--primary" @click="emit('checkout')">
          {{ t('cart.checkout') }}
        </el-button>
      </div>
    </template>
  </el-drawer>
</template>

<style scoped>
.cart-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 80px 20px;
  text-align: center;
}

.empty-text {
  font-size: 1.1rem;
  color: #718096;
  font-weight: 500;
  margin: 0;
}

.cart-items {
  display: flex;
  flex-direction: column;
}

.section-title {
  font-size: 1rem;
  font-weight: 600;
  color: #2d3748;
  margin: 0 0 12px 0;
}

.nutrition-summary {
  padding: 0 4px;
}

.order-summary {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.95rem;
  color: #4a5568;
}

.summary-discount {
  color: #48bb78;
}

.summary-total {
  font-size: 1.3rem;
  font-weight: 700;
  color: #1a365d;
}

.cart-actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 20px;
  padding: 16px 0;
}

.action-btn {
  width: 100%;
}

.action-btn--primary {
  min-height: 56px;
  font-size: 1.15rem;
  font-weight: 700;
}
</style>
