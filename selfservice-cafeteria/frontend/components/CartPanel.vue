<template>
  <Transition
    enter-active-class="transition-transform duration-300 ease-out"
    enter-from-class="translate-x-full"
    enter-to-class="translate-x-0"
    leave-active-class="transition-transform duration-300 ease-in"
    leave-from-class="translate-x-0"
    leave-to-class="translate-x-full"
  >
    <div
      v-if="cartStore.isOpen"
      class="fixed inset-y-0 right-0 w-full max-w-md bg-surface shadow-2xl z-50 flex flex-col"
    >
      <div class="p-6 border-b border-border flex items-center justify-between">
        <h2 class="text-2xl font-bold">{{ $t('yourCart') }}</h2>
        <button
          @click="cartStore.toggleCart"
          class="text-3xl hover:text-danger transition-all touch-target"
        >
          ✕
        </button>
      </div>

      <div class="flex-1 overflow-y-auto p-6">
        <div v-if="cartStore.items.length === 0" class="text-center py-12">
          <p class="text-xl text-text/60">{{ $t('cartEmpty') }}</p>
        </div>

        <div v-else class="space-y-4">
          <div
            v-for="item in cartStore.items"
            :key="item.product.id"
            class="flex items-center gap-4 bg-surface rounded-xl p-4"
          >
            <img
              :src="item.product.image"
              class="w-20 h-20 rounded-lg object-cover bg-muted"
            />

            <div class="flex-1">
              <p class="font-bold">{{ item.product.name }}</p>
              <p class="text-sm text-text/60">Bs. {{ item.product.price.toLocaleString() }}</p>
            </div>

            <div class="flex items-center gap-2">
              <button
                @click="cartStore.updateQuantity(item.product.id, item.quantity - 1)"
                class="w-8 h-8 bg-danger/10 hover:bg-danger/20 text-danger rounded-lg font-bold transition-all touch-target"
              >
                -
              </button>

              <span class="w-8 text-center font-bold">{{ item.quantity }}</span>

              <button
                @click="cartStore.updateQuantity(item.product.id, item.quantity + 1)"
                class="w-8 h-8 bg-accent hover:bg-green-600 text-white rounded-lg font-bold transition-all touch-target"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="cartStore.items.length > 0" class="p-6 border-t border-border space-y-4">
        <div class="flex justify-between text-lg">
          <span>{{ $t('calories') }}</span>
          <span>{{ cartStore.totalCalories }}</span>
        </div>

        <div class="flex justify-between text-2xl font-bold">
          <span>{{ $t('total') }}</span>
          <span class="text-primary">Bs. {{ cartStore.subtotal.toLocaleString() }}</span>
        </div>

        <div class="flex gap-3">
          <button
            @click="cartStore.clearCart"
            class="flex-1 bg-danger/10 hover:bg-danger/20 text-danger font-bold py-3 rounded-xl transition-all touch-target"
          >
            {{ $t('clear') }}
          </button>

          <NuxtLink
            to="/checkout"
            @click="cartStore.toggleCart"
            class="flex-1 bg-accent hover:bg-green-600 text-white text-center font-bold py-3 rounded-xl transition-all touch-target"
          >
            {{ $t('checkout') }}
          </NuxtLink>
        </div>
      </div>
    </div>
  </Transition>

  <div
    v-if="cartStore.isOpen"
    class="fixed inset-0 bg-black/50 z-40"
    @click="cartStore.toggleCart"
  ></div>
</template>

<script setup lang="ts">
const cartStore = useCartStore()
</script>
