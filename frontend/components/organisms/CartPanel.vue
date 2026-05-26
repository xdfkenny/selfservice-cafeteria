<script setup lang="ts">
import { computed } from 'vue'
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
    :with-header="false"
    class="cart-drawer"
    @close="emit('close')"
  >
    <div class="cart-panel">
      <header class="cart-panel__header">
        <div>
          <span class="kiosk-chip kiosk-chip--primary">{{ t('cart.title') }}</span>
          <h2 class="cart-panel__title">{{ t('cart.title') }}</h2>
        </div>
        <KioskButton variant="ghost" size="small" icon="close" icon-only @click="emit('close')" />
      </header>

      <div v-if="isEmpty" class="cart-panel__empty">
        <div class="cart-panel__empty-badge">
          <KioskIcon name="shopping_cart" size="xl" tone="steel" :filled="true" />
        </div>
        <h3>{{ t('cart.empty') }}</h3>
        <p>{{ t('cart.browseMenu') }}</p>
        <KioskButton variant="primary" size="large" icon="restaurant_menu" @click="emit('addMore')">
          {{ t('cart.browseMenu') }}
        </KioskButton>
      </div>

      <template v-else>
        <div class="cart-panel__items">
          <CartItem
            v-for="(item, index) in items"
            :key="`${item.productId}-${index}`"
            :item="item"
            editable
            @update-quantity="(item: any, qty: number) => cartStore.updateQuantity(item.productId, qty)"
            @remove="(item: any) => cartStore.removeItem(item.productId)"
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
    linear-gradient(180deg, rgba(255, 251, 244, 0.98) 0%, rgba(244, 237, 225, 1) 100%);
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
.cart-panel__summary {
  border: 1px solid rgba(209, 197, 180, 0.9);
  border-radius: 28px;
  background: rgba(255, 251, 244, 0.94);
  box-shadow: var(--kiosk-shadow-soft);
}

.cart-panel__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 30px 22px;
  text-align: center;
}

.cart-panel__empty-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 92px;
  height: 92px;
  border-radius: 28px;
  background: rgba(243, 235, 224, 0.9);
}

.cart-panel__empty h3,
.cart-panel__empty p {
  margin: 0;
}

.cart-panel__empty h3 {
  font-family: var(--kiosk-display-font);
  font-size: 1.8rem;
  line-height: 0.95;
  text-transform: uppercase;
}

.cart-panel__empty p {
  color: var(--kiosk-text-muted);
  font-weight: 700;
}

.cart-panel__items {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.cart-panel__nutrition,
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
  background: linear-gradient(180deg, rgba(244, 237, 225, 0) 0%, rgba(244, 237, 225, 1) 36%);
}
</style>
