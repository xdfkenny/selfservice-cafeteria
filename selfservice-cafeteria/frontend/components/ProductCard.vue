<template>
  <div class="bg-surface rounded-2xl overflow-hidden shadow-lg transition-all hover:shadow-xl">
    <div class="relative">
      <img
        :src="product.image"
        :alt="product.name"
        class="w-full h-48 object-cover bg-muted"
      />

      <div
        v-if="product.isDailySpecial"
        class="absolute top-3 left-3 bg-secondary text-white px-3 py-1 rounded-lg text-sm font-bold"
      >
        {{ $t('dailySpecial') }}
      </div>

      <div
        v-if="product.stock === 0"
        class="absolute top-3 right-3 bg-danger text-white px-3 py-1 rounded-lg text-sm font-bold"
      >
        {{ $t('soldOut') }}
      </div>

      <div
        v-else-if="product.stock <= 5"
        class="absolute top-3 right-3 bg-danger/80 text-white px-3 py-1 rounded-lg text-sm font-bold"
      >
        {{ $t('onlyLeft', { count: product.stock }) }}
      </div>

      <button
        v-if="authStore.isAuthenticated"
        @click.stop="toggleFavorite"
        class="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow-md transition-all"
        :aria-label="isFav ? $t('removeFromFavorites') : $t('addToFavorites')"
      >
        <span class="text-xl">{{ isFav ? '❤️' : '🤍' }}</span>
      </button>
    </div>

    <div class="p-5">
      <h3 class="text-xl font-bold mb-2">{{ product.name }}</h3>

      <div class="flex flex-wrap gap-2 mb-3">
        <span
          v-for="tag in product.dietaryTags"
          :key="tag"
          class="text-xs px-2 py-1 rounded-full bg-accent/10 text-accent font-bold"
        >
          {{ $t(tag) }}
        </span>
      </div>

      <div v-if="product.allergens.length > 0" class="mb-3">
        <p class="text-sm text-danger">
          ⚠️ {{ $t('contains') }}: {{ product.allergens.join(', ') }}
        </p>
      </div>

      <div class="flex items-center justify-between">
        <p class="text-2xl font-bold text-primary">Bs. {{ product.price.toLocaleString() }}</p>

        <div class="flex items-center gap-2">
          <button
            v-if="quantity > 0"
            @click="decrement"
            class="w-10 h-10 bg-danger/10 hover:bg-danger/20 text-danger rounded-lg font-bold text-xl transition-all touch-target"
          >
            -
          </button>

          <span v-if="quantity > 0" class="text-lg font-bold w-8 text-center">{{ quantity }}</span>

          <button
            @click="increment"
            :disabled="product.stock === 0"
            class="w-10 h-10 bg-accent hover:bg-green-600 text-white rounded-lg font-bold text-xl transition-all touch-target disabled:opacity-50"
          >
            +
          </button>
        </div>
      </div>

      <div class="mt-3 text-sm text-text/60">
        <span>🔥 {{ product.nutrition.calories }} cal</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Product } from '../../shared/types'

const props = defineProps<{
  product: Product
}>()

const cartStore = useCartStore()
const authStore = useAuthStore()
const userStore = useUserStore()

const quantity = computed(() => {
  const item = cartStore.items.find(i => i.product.id === props.product.id)
  return item?.quantity ?? 0
})

const isFav = computed(() => userStore.isFavorite(props.product.id))

function increment() {
  cartStore.addToCart(props.product)
}

function decrement() {
  cartStore.updateQuantity(props.product.id, quantity.value - 1)
}

function toggleFavorite() {
  if (isFav.value) {
    userStore.removeFavorite(props.product.id)
  } else {
    userStore.addFavorite(props.product.id)
  }
}
</script>
