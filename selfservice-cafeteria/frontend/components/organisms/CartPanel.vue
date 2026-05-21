<template>
  <el-drawer
    v-model="cartStore.isOpen"
    :size="'60%'"
    :with-header="false"
    :destroy-on-close="false"
    direction="rtl"
    class="cart-drawer"
  >
    <div class="cart-panel h-full flex flex-col">
      <div class="cart-header p-6 border-b border-border flex items-center justify-between">
        <h2 class="text-2xl font-bold">{{ $t('yourCart') }}</h2>
        <el-button
          circle
          size="large"
          @click="cartStore.toggleCart"
        >
          <span class="text-xl">✕</span>
        </el-button>
      </div>

      <div class="cart-items flex-1 overflow-y-auto p-6">
        <div v-if="cartStore.items.length === 0" class="empty-state h-full flex flex-col items-center justify-center">
          <Vue3Lottie
            :animation-data="emptyCartAnimation"
            :height="200"
            :width="200"
            class="mb-4"
          />
          <p class="text-xl text-text/60">{{ $t('cartEmpty') }}</p>
          <el-button type="primary" class="mt-4" @click="cartStore.toggleCart">
            {{ $t('startOrdering') }}
          </el-button>
        </div>

        <div v-else class="space-y-4">
          <CartItem
            v-for="item in cartStore.items"
            :key="item.product.id"
            :item="item"
            @update="updateItem"
            @remove="removeItem"
          />
        </div>
      </div>

      <div v-if="cartStore.items.length > 0" class="cart-footer p-6 border-t border-border space-y-4">
        <div class="nutrition-summary bg-background rounded-xl p-4">
          <div class="flex justify-between items-center mb-2">
            <span class="text-sm text-text/70">{{ $t('totalCalories') }}</span>
            <span class="font-bold">{{ cartStore.totalCalories }} / {{ dailyCalorieGoal }} cal</span>
          </div>
          <el-progress
            :percentage="Math.min(caloriePercentage, 100)"
            :color="calorieBarColor"
            :stroke-width="10"
            :show-text="false"
          />
          <el-alert
            v-if="isOverLimit"
            :title="$t('calorieWarning')"
            type="error"
            :closable="false"
            class="mt-2"
          />
          <p v-else-if="remainingCalories > 0" class="text-sm text-text/60 mt-2">
            {{ $t('caloriesRemaining', { count: remainingCalories }) }}
          </p>
        </div>

        <div class="order-summary space-y-2">
          <div class="flex justify-between text-lg">
            <span>{{ $t('subtotal') }}</span>
            <span class="font-bold">{{ formatPrice(cartStore.subtotal) }}</span>
          </div>
          <div class="flex justify-between text-sm text-text/60">
            <span>{{ $t('items') }}</span>
            <span>{{ cartStore.itemCount }}</span>
          </div>
        </div>

        <div class="cart-actions flex gap-3">
          <el-button
            class="flex-1"
            size="large"
            @click="cartStore.clearCart"
          >
            {{ $t('clear') }}
          </el-button>

          <el-button
            type="primary"
            class="flex-1"
            size="large"
            @click="proceedToPayment"
          >
            {{ $t('proceedToPayment') }}
          </el-button>
        </div>
      </div>
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { Vue3Lottie } from 'vue3-lottie'
import type { CartItem } from '~/types'

const cartStore = useCartStore()
const { formatPrice } = useCurrency()
const { dailyCalorieGoal, todayCalories, remainingCalories, isOverLimit } = useCalorieTracker()

const caloriePercentage = computed(() => {
  if (dailyCalorieGoal.value === 0) return 0
  return (todayCalories.value / dailyCalorieGoal.value) * 100
})

const calorieBarColor = computed(() => {
  const pct = caloriePercentage.value
  if (pct > 100) return '#f56c6c'
  if (pct >= 80) return '#f97316'
  if (pct >= 50) return '#e6a23c'
  return '#67c23a'
})

const emptyCartAnimation = ref({
  v: '5.5.7',
  fr: 60,
  ip: 0,
  op: 180,
  w: 500,
  h: 500,
  nm: 'Empty Cart',
  ddd: 0,
  assets: [],
  layers: []
})

function updateItem(productId: string, quantity: number) {
  cartStore.updateQuantity(productId, quantity)
}

function removeItem(productId: string) {
  cartStore.removeFromCart(productId)
}

function proceedToPayment() {
  cartStore.toggleCart()
  navigateTo('/checkout')
}
</script>

<style scoped>
.cart-drawer :deep(.el-drawer__body) {
  padding: 0;
}

.empty-state {
  min-height: 300px;
}
</style>
