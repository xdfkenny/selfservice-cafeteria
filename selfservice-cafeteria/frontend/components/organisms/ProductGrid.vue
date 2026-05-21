<template>
  <div class="product-grid flex flex-col h-full">
    <div class="filter-bar flex flex-wrap items-center gap-4 p-4 bg-surface border-b border-border">
      <el-input
        v-model="productStore.searchQuery"
        :placeholder="$t('searchProducts')"
        prefix-icon="Search"
        clearable
        class="w-64"
        @input="productStore.setSearchQuery"
      />

      <div class="category-tabs flex gap-2 overflow-x-auto">
        <el-button
          :type="productStore.selectedCategory === 'all' ? 'primary' : 'default'"
          size="small"
          @click="productStore.setCategory('all')"
        >
          {{ $t('all') }}
        </el-button>
        <el-button
          v-for="cat in productStore.categories"
          :key="cat"
          :type="productStore.selectedCategory === cat ? 'primary' : 'default'"
          size="small"
          @click="productStore.setCategory(cat)"
        >
          {{ $t(cat) }}
        </el-button>
      </div>

      <div class="dietary-filters flex gap-2">
        <el-tag
          v-for="filter in availableDietaryFilters"
          :key="filter"
          :type="productStore.dietaryFilters.includes(filter) ? 'success' : 'info'"
          class="cursor-pointer"
          @click="productStore.toggleDietaryFilter(filter)"
        >
          {{ $t(filter) }}
        </el-tag>
      </div>
    </div>

    <div v-if="productStore.isLoading" class="flex-1 flex items-center justify-center">
      <el-skeleton :rows="5" animated />
    </div>

    <div v-else-if="productStore.filteredProducts.length === 0" class="flex-1 flex items-center justify-center">
      <el-empty :description="$t('noProductsFound')">
        <el-button type="primary" @click="clearFilters">
          {{ $t('clearFilters') }}
        </el-button>
      </el-empty>
    </div>

    <RecycleScroller
      v-else
      class="flex-1 overflow-y-auto p-4"
      :items="productStore.filteredProducts"
      :item-size="320"
      key-field="id"
      :buffer="500"
    >
      <template #default="{ item }">
        <ProductCard :product="item" class="mb-4" />
      </template>
    </RecycleScroller>
  </div>
</template>

<script setup lang="ts">
import { RecycleScroller } from 'vue-virtual-scroller'
import 'vue-virtual-scroller/dist/vue-virtual-scroller.css'

const productStore = useProductStore()

const availableDietaryFilters = ['vegetarian', 'vegan', 'gluten-free', 'dairy-free', 'halal', 'kosher']

onMounted(() => {
  if (productStore.products.length === 0) {
    productStore.loadProducts()
  }
})

function clearFilters() {
  productStore.setCategory('all')
  productStore.setSearchQuery('')
  productStore.dietaryFilters = []
}
</script>

<style scoped>
.product-grid {
  height: 100%;
}

.category-tabs::-webkit-scrollbar {
  display: none;
}
</style>
