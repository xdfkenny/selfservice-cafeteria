<script setup lang="ts">
import { computed } from 'vue'
import { ShoppingCart } from '@element-plus/icons-vue'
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
    :size="'var(--kiosk-cart-drawer-size)'"
    :title="t('cart.title')"
    :with-header="true"
    @close="emit('close')"
    class="cart-drawer"
  >
    <div v-if="isEmpty" class="cart-empty">
      <el-icon :size="64" color="var(--kiosk-text-muted)"><ShoppingCart /></el-icon>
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
          color="var(--kiosk-warning)"
        />
        <NutritionalRow
          :label="t('product.nutrition.protein')"
          :value="totalProtein"
          :max="dailyProteinMax"
          color="var(--kiosk-success)"
        />
        <NutritionalRow
          :label="t('product.nutrition.carbs')"
          :value="totalCarbs"
          :max="dailyCarbsMax"
          color="var(--kiosk-primary)"
        />
        <NutritionalRow
          :label="t('product.nutrition.fat')"
          :value="totalFat"
          :max="dailyFatMax"
          color="var(--kiosk-warning)"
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
:deep(.cart-drawer) {
  background: var(--kiosk-page-bg);
}

:deep(.cart-drawer .el-drawer__header) {
  align-items: center;
  min-height: 76px;
  padding:
    calc(var(--kiosk-safe-top) + 22px)
    calc(var(--kiosk-safe-right) + 24px)
    22px
    calc(var(--kiosk-safe-left) + 24px);
  margin-bottom: 0;
  border-bottom: 1px solid var(--kiosk-border);
  background: var(--kiosk-surface-strong);
  color: var(--kiosk-text);
  font-size: 1.15rem;
  font-weight: 900;
}

:deep(.cart-drawer .el-drawer__body) {
  padding:
    18px
    calc(var(--kiosk-safe-right) + 18px)
    calc(var(--kiosk-safe-bottom) + 18px)
    calc(var(--kiosk-safe-left) + 18px);
}

.cart-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 80px 20px;
  text-align: center;
  background: var(--kiosk-surface-strong);
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: var(--kiosk-radius-lg);
  box-shadow: var(--kiosk-shadow-soft);
}

.empty-text {
  font-size: 1.1rem;
  color: var(--kiosk-text-muted);
  font-weight: 800;
  margin: 0;
}

.cart-items {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.section-title {
  font-size: 1rem;
  font-weight: 900;
  color: var(--kiosk-text);
  margin: 0 0 12px 0;
}

.nutrition-summary {
  padding: 16px;
  background: var(--kiosk-surface-strong);
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: var(--kiosk-radius-md);
  box-shadow: var(--kiosk-shadow-soft);
}

.order-summary {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
  background: var(--kiosk-surface-strong);
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: var(--kiosk-radius-md);
  box-shadow: var(--kiosk-shadow-soft);
}

.summary-row {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

.summary-discount {
  color: var(--kiosk-success);
}

.summary-total {
  font-size: 1.35rem;
  font-weight: 900;
  color: var(--kiosk-primary-strong);
}

.cart-actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
  position: sticky;
  bottom: 0;
  z-index: 2;
  margin-top: 18px;
  padding: 16px 0 var(--kiosk-safe-bottom);
  background: linear-gradient(180deg, rgba(238, 243, 248, 0) 0%, var(--kiosk-page-bg) 24%);
}

.action-btn {
  width: 100%;
}

.action-btn--primary {
  min-height: 64px;
  font-size: 1.15rem;
  font-weight: 900;
}

:global(html.viewport-phone) :deep(.cart-drawer .el-drawer__body) {
  padding:
    12px
    calc(var(--kiosk-safe-right) + 12px)
    calc(var(--kiosk-safe-bottom) + 12px)
    calc(var(--kiosk-safe-left) + 12px);
}
</style>
