<template>
  <KioskLayout>
    <div class="kiosk-container py-8 space-y-8">
      <!-- User Balance Card -->
      <div v-if="userStore.currentUser">
        <el-card class="bg-primary text-white border-0">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-6">
              <el-avatar
                :src="userStore.currentUser.photo"
                :size="80"
                class="bg-white/20"
              >
                <el-icon><UserFilled /></el-icon>
              </el-avatar>
              <div>
                <h2 class="text-3xl font-bold">{{ userStore.currentUser.name }}</h2>
                <p class="text-lg opacity-90">{{ userStore.currentUser.grade }}</p>
              </div>
            </div>

            <div class="text-right">
              <p class="text-lg opacity-90">{{ $t('balance') }}</p>
              <el-statistic
                :value="userStore.balance"
                :precision="0"
                class="balance-stat"
                :value-style="{
                  color: balanceColor,
                  fontSize: '2.5rem',
                  fontWeight: '700'
                }"
              >
                <template #prefix>
                  <span class="text-2xl mr-1">{{ symbol }}</span>
                </template>
              </el-statistic>
              
              <el-alert
                v-if="userStore.isLowBalance"
                :title="$t('lowBalance')"
                type="error"
                :closable="false"
                class="mt-2 !bg-danger/20 !border-danger"
              >
                <template #title>
                  <span class="text-white font-bold">{{ $t('lowBalance') }}</span>
                </template>
              </el-alert>
            </div>
          </div>
        </el-card>
      </div>

      <!-- Quick Actions -->
      <div class="grid grid-cols-2 gap-6">
        <NuxtLink to="/menu">
          <el-card class="hover:shadow-xl transition-all cursor-pointer h-full" shadow="hover">
            <div class="text-center py-8">
              <div class="text-6xl mb-4">🍽️</div>
              <h3 class="text-2xl font-bold">{{ $t('menu') }}</h3>
              <p class="text-text/70 mt-2">{{ $t('browseMenu') }}</p>
            </div>
          </el-card>
        </NuxtLink>

        <NuxtLink to="/account">
          <el-card class="hover:shadow-xl transition-all cursor-pointer h-full" shadow="hover">
            <div class="text-center py-8">
              <div class="text-6xl mb-4">👤</div>
              <h3 class="text-2xl font-bold">{{ $t('account') }}</h3>
              <p class="text-text/70 mt-2">{{ $t('viewAccount') }}</p>
            </div>
          </el-card>
        </NuxtLink>
      </div>

      <!-- Favorites -->
      <div v-if="favoriteProducts.length > 0">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-2xl font-bold text-primary">{{ $t('favorites') }}</h3>
          <NuxtLink to="/menu">
            <el-button type="primary" link>
              {{ $t('menu') }}
              <el-icon><ArrowRight /></el-icon>
            </el-button>
          </NuxtLink>
        </div>
        <div class="grid grid-cols-3 gap-4">
          <ProductCard
            v-for="product in favoriteProducts"
            :key="product.id"
            :product="product"
          />
        </div>
      </div>

      <!-- Frequently Ordered -->
      <div v-if="frequentProducts.length > 0">
        <h3 class="text-2xl font-bold text-primary mb-4">{{ $t('frequentItems') }}</h3>
        <div class="grid grid-cols-3 gap-4">
          <el-card
            v-for="product in frequentProducts"
            :key="product.id"
            shadow="hover"
            class="cursor-pointer"
            @click="$router.push(`/product/${product.id}`)"
          >
            <div class="flex items-center gap-4">
              <img
                :src="product.image"
                :alt="product.name"
                class="w-20 h-20 rounded-xl object-cover bg-muted"
              />
              <div class="flex-1 min-w-0">
                <h4 class="font-bold truncate">{{ product.name }}</h4>
                <PriceTag :price="product.price" size="sm" />
              </div>
              <KioskButton
                variant="primary"
                size="default"
                @click.stop="cartStore.addToCart(product)"
              >
                {{ $t('orderAgain') }}
              </KioskButton>
            </div>
          </el-card>
        </div>
      </div>

      <!-- Daily Specials -->
      <div v-if="productStore.dailySpecials.length > 0">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-2xl font-bold text-primary">{{ $t('dailySpecial') }}</h3>
        </div>
        <div class="grid grid-cols-3 gap-4">
          <ProductCard
            v-for="product in productStore.dailySpecials.slice(0, 3)"
            :key="product.id"
            :product="product"
          />
        </div>
      </div>
    </div>
  </KioskLayout>
</template>

<script setup lang="ts">
import { UserFilled, ArrowRight } from '@element-plus/icons-vue'
import KioskLayout from '~/components/templates/KioskLayout.vue'
import type { Product } from '../../shared/types'

definePageMeta({ middleware: 'auth', title: 'home' })

const userStore = useUserStore()
const productStore = useProductStore()
const cartStore = useCartStore()
const { symbol } = useCurrency()

const favoriteProducts = computed(() =>
  userStore.favorites
    .map(id => productStore.products.find(p => p.id === id))
    .filter((p): p is Product => !!p)
)

const frequentProducts = computed(() =>
  userStore.frequentItems
    .map(id => productStore.products.find(p => p.id === id))
    .filter((p): p is Product => !!p)
    .slice(0, 6)
)

const balanceColor = computed(() => {
  if (userStore.balance < 500) return '#f56c6c'
  if (userStore.balance < 2000) return '#e6a23c'
  return '#67c23a'
})

onMounted(() => {
  productStore.loadProducts()
})
</script>

<style scoped>
.balance-stat :deep(.el-statistic__number) {
  color: inherit;
}
</style>
