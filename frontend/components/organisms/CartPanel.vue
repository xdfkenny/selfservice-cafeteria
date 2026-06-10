<script setup lang="ts">
import { computed } from 'vue'
import type { CartItem } from 'shared/types/index'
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
const tax = computed(() => cartStore.tax)
const total = computed(() => cartStore.totalWithTax)
const totalCalories = computed(() => cartStore.totalCalories)
const totalProtein = computed(() => cartStore.totalProtein)
const totalCarbs = computed(() => cartStore.totalCarbs)
const totalFat = computed(() => cartStore.totalFat)

const dailyCalorieMax = 2000
const dailyProteinMax = 50
const dailyCarbsMax = 300
const dailyFatMax = 65

function updateItemQuantity(item: CartItem, qty: number) {
  cartStore.updateLineQuantity(cartStore.getLineId(item), qty)
}

function removeItem(item: CartItem) {
  cartStore.removeLine(cartStore.getLineId(item))
}

function handleUpdateQuantity(item: CartItem, qty: number) {
  updateItemQuantity(item, qty)
}

function handleRemove(item: CartItem) {
  removeItem(item)
}
</script>

<template>
  <el-drawer
    :model-value="visible"
    direction="rtl"
    :size="'var(--kiosk-cart-drawer-size)'"
    :with-header="false"
    class="cart-drawer"
    @close="emit('close')"
  >
    <div class="cart-panel">
      <header class="cart-panel__header">
        <div>
              <el-tag>{{ t('cart.title') }}</el-tag>
          <h2 class="cart-panel__title">{{ t('cart.title') }}</h2>
        </div>
        <KioskButton variant="ghost" size="small" icon="close" icon-only @click="emit('close')" />
      </header>

      <el-empty v-if="isEmpty" :description="t('cart.empty')" :image-size="120">
        <KioskButton variant="primary" size="large" icon="restaurant_menu" @click="emit('addMore')">
          {{ t('cart.browseMenu') }}
        </KioskButton>
      </el-empty>

      <template v-else>
        <div class="cart-panel__items">
          <CartItem
            v-for="item in items"
            :key="cartStore.getLineId(item)"
            :item="item"
            editable
            @update-quantity="handleUpdateQuantity"
            @remove="handleRemove"
          />
        </div>

        <section class="cart-panel__nutrition">
          <div class="cart-panel__section-head">
            <KioskIcon name="monitor_heart" size="md" tone="success" :filled="true" />
            <h3>{{ t('cart.nutritionSummary') }}</h3>
          </div>
          <NutritionalRow :label="t('product.nutrition.calories')" :value="totalCalories" :max="dailyCalorieMax" unit="cal" color="var(--kiosk-warning)" />
          <NutritionalRow :label="t('product.nutrition.protein')" :value="totalProtein" :max="dailyProteinMax" color="var(--kiosk-success)" />
          <NutritionalRow :label="t('product.nutrition.carbs')" :value="totalCarbs" :max="dailyCarbsMax" color="var(--kiosk-primary)" />
          <NutritionalRow :label="t('product.nutrition.fat')" :value="totalFat" :max="dailyFatMax" color="var(--kiosk-accent)" />
        </section>

        <section class="cart-panel__suggestions">
          <div class="cart-panel__section-head">
            <KioskIcon name="add_circle" size="md" tone="primary" :filled="true" />
            <h3>{{ t('menu.popular') }}</h3>
          </div>
          <div class="cart-panel__suggestion-track kiosk-no-scrollbar">
            <button type="button" class="cart-panel__suggestion" @click="emit('addMore')">
              <KioskIcon name="local_cafe" size="md" tone="primary" :filled="true" />
              <span>{{ t('menu.categories.beverages') }}</span>
            </button>
            <button type="button" class="cart-panel__suggestion" @click="emit('addMore')">
              <KioskIcon name="cookie" size="md" tone="warning" :filled="true" />
              <span>{{ t('menu.categories.snacks') }}</span>
            </button>
            <button type="button" class="cart-panel__suggestion" @click="emit('addMore')">
              <KioskIcon name="icecream" size="md" tone="danger" />
              <span>{{ t('menu.categories.desserts') }}</span>
            </button>
          </div>
        </section>

        <section class="cart-panel__summary">
          <div class="cart-panel__row">
            <span>{{ t('cart.subtotal') }}</span>
            <strong>{{ formatCurrency(subtotal) }}</strong>
          </div>
          <div
            v-for="discount in discounts"
            :key="discount.label"
            class="cart-panel__row cart-panel__row--discount"
          >
            <span>{{ discount.label }}</span>
            <strong>-{{ formatCurrency(discount.amount) }}</strong>
          </div>
          <div class="cart-panel__row">
            <span>{{ t('cart.tax') }}</span>
            <strong>{{ formatCurrency(tax) }}</strong>
          </div>
          <div class="cart-panel__row cart-panel__row--final">
            <span>{{ t('cart.total') }}</span>
            <strong>{{ formatCurrency(total) }}</strong>
          </div>
        </section>

        <footer class="cart-panel__actions">
          <KioskButton variant="secondary" size="large" icon="add_circle" block @click="emit('addMore')">
            {{ t('cart.addMore') }}
          </KioskButton>
          <KioskButton variant="primary" size="xlarge" icon="shopping_cart_checkout" block @click="emit('checkout')">
            {{ t('cart.checkout') }}
          </KioskButton>
        </footer>
      </template>
    </div>
  </el-drawer>
</template>

<style scoped>
:deep(.cart-drawer) {
  background: var(--kiosk-paper-strong);
}

:deep(.cart-drawer .el-drawer__body) {
  padding: 0;
}

.cart-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 100%;
  padding:
    calc(var(--kiosk-safe-top) + 22px)
    calc(var(--kiosk-safe-right) + 18px)
    calc(var(--kiosk-safe-bottom) + 18px)
    calc(var(--kiosk-safe-left) + 18px);
  background:
    radial-gradient(circle at top right, rgba(183, 255, 69, 0.12), transparent 26%),
    rgba(255, 251, 244, 0.98);
}

.cart-panel__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
}

.cart-panel__title {
  margin: 10px 0 0;
  font-family: var(--kiosk-display-font);
  font-size: 2rem;
  line-height: 0.92;
  text-transform: uppercase;
  color: var(--kiosk-text);
}

.cart-panel__empty,
.cart-panel__nutrition,
.cart-panel__suggestions,
.cart-panel__summary {
  border: 1px solid rgba(92, 109, 112, 0.16);
  border-radius: 8px;
  background: rgba(255, 251, 244, 0.94);
  box-shadow: 0 10px 24px rgba(72, 74, 71, 0.08);
}

.cart-panel__items {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.cart-panel__nutrition,
.cart-panel__suggestions,
.cart-panel__summary {
  padding: 18px;
}

.cart-panel__section-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.cart-panel__section-head h3 {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.34rem;
  line-height: 0.96;
  text-transform: uppercase;
}

.cart-panel__suggestion-track {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  scroll-snap-type: x proximity;
}

.cart-panel__suggestion {
  scroll-snap-align: start;
  display: inline-flex;
  min-width: 164px;
  min-height: 82px;
  align-items: center;
  justify-content: center;
  gap: 10px;
  border: 1px solid rgba(92, 109, 112, 0.14);
  border-radius: 8px;
  background: linear-gradient(135deg, rgba(255, 242, 117, 0.36), rgba(255, 253, 248, 0.92));
  color: var(--kiosk-text);
  font-weight: 1000;
  cursor: pointer;
}

.cart-panel__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 0.92rem;
  font-weight: 800;
  color: var(--kiosk-text-muted);
}

.cart-panel__row + .cart-panel__row {
  margin-top: 10px;
}

.cart-panel__row strong {
  color: var(--kiosk-text);
}

.cart-panel__row--discount,
.cart-panel__row--discount strong {
  color: var(--kiosk-success);
}

.cart-panel__row--final {
  padding-top: 12px;
  border-top: 1px dashed rgba(209, 197, 180, 0.92);
  color: var(--kiosk-text);
}

.cart-panel__row--final strong {
  font-family: var(--kiosk-display-font);
  font-size: 1.8rem;
  line-height: 0.92;
  color: var(--kiosk-accent);
}

.cart-panel__actions {
  position: sticky;
  bottom: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: auto;
  padding-top: 8px;
  background: rgba(244, 237, 225, 1);
}
</style>
