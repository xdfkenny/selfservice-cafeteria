<template>
  <MenuLayout>
    <div class="space-y-6">
      <!-- Search Bar -->
      <div class="flex gap-4">
        <KioskInput
          v-model="searchQuery"
          :placeholder="$t('search')"
          prefix-icon
          class="flex-1"
          @input="productStore.setSearchQuery(searchQuery)"
        />
      </div>

      <!-- Category Navigation -->
      <div class="flex gap-3 overflow-x-auto pb-2">
        <el-check-tag
          :checked="productStore.selectedCategory === 'all'"
          size="large"
          class="text-lg font-bold whitespace-nowrap px-6 py-3"
          @change="productStore.setCategory('all')"
        >
          {{ $t('all') }}
        </el-check-tag>
        
        <el-check-tag
          v-for="category in productStore.categories"
          :key="category"
          :checked="productStore.selectedCategory === category"
          size="large"
          class="text-lg font-bold whitespace-nowrap px-6 py-3"
          @change="productStore.setCategory(category)"
        >
          {{ $t(category.replace('-', '')) }}
        </el-check-tag>
      </div>

      <!-- Dietary Filters -->
      <div class="flex gap-3 flex-wrap">
        <el-check-tag
          v-for="filter in dietaryFilters"
          :key="filter"
          :checked="productStore.dietaryFilters.includes(filter)"
          size="large"
          class="text-base font-bold px-4 py-2"
          @change="productStore.toggleDietaryFilter(filter)"
        >
          <el-icon class="mr-1"><component :is="getFilterIcon(filter)" /></el-icon>
          {{ $t(filter) }}
        </el-check-tag>
      </div>

      <!-- Combos Section -->
      <div v-if="comboProducts.length > 0" class="space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="text-2xl font-bold text-primary">{{ $t('combos') }}</h2>
        </div>
        <div class="grid grid-cols-3 gap-6">
          <ComboCard
            v-for="product in comboProducts"
            :key="product.id"
            :product="product"
          />
        </div>
      </div>

      <!-- Loading State -->
      <div v-if="productStore.isLoading" class="text-center py-12">
        <el-skeleton :rows="6" animated />
      </div>

      <!-- Product Grid -->
      <div v-else class="grid grid-cols-3 gap-6">
        <ProductCard
          v-for="product in productStore.filteredProducts"
          :key="product.id"
          :product="product"
        />
      </div>

      <!-- Empty State -->
      <div v-if="!productStore.isLoading && productStore.filteredProducts.length === 0" class="text-center py-12">
        <el-empty :description="$t('noProductsFound')">
          <template #image>
            <el-icon :size="80" class="text-gray-300"><Goods /></el-icon>
          </template>
        </el-empty>
      </div>
    </div>
  </MenuLayout>
</template>

<script setup lang="ts">
import { Goods, Food, Bowl, FirstAidKit, KnifeFork, Sugar } from '@element-plus/icons-vue'
import MenuLayout from '~/components/templates/MenuLayout.vue'

definePageMeta({ middleware: 'auth', title: 'menu' })

const productStore = useProductStore()
const searchQuery = ref('')

const dietaryFilters = ['vegetarian', 'vegan', 'glutenFree', 'halal', 'lowSodium', 'lowSugar']

const comboProducts = computed(() =>
  productStore.products.filter(p => p.isCombo && p.isAvailable)
)

function getFilterIcon(filter: string) {
  switch (filter) {
    case 'vegetarian': return Food
    case 'vegan': return Bowl
    case 'glutenFree': return FirstAidKit
    case 'halal': return KnifeFork
    case 'lowSodium': return FirstAidKit
    case 'lowSugar': return Sugar
    default: return Goods
  }
}

onMounted(() => {
  productStore.loadProducts()
})
</script>
