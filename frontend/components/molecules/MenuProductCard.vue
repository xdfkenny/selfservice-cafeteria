<script setup lang="ts">
import { computed } from 'vue'
import type { Product } from 'shared/types/index'
import { formatCurrency } from '~/utils/formatCurrency'
import { useI18n } from '#imports'

const props = defineProps<{
  product: Product
}>()

const emit = defineEmits<{
  addToCart: [product: Product]
}>()

const { t, locale } = useI18n()

const productName = computed(() => props.product.name[locale.value] || props.product.name.en)
</script>

<template>
  <article
    class="bg-white/95 rounded-3xl overflow-hidden shadow-sm border border-[#d1c5b4]/70
           transition-all duration-200 hover:shadow-lg hover:-translate-y-1
           flex flex-col"
  >
    <div class="relative aspect-[4/3] overflow-hidden bg-[#f0ebe3]">
      <NuxtImg
        :src="product.image"
        :alt="productName"
        class="w-full h-full object-cover"
        loading="lazy"
        width="400"
        height="300"
        fit="cover"
      />
      <div
        v-if="product.stock === 0"
        class="absolute inset-0 bg-black/50 flex items-center justify-center"
      >
        <span class="text-white font-black text-lg bg-black/60 px-6 py-2 rounded-full backdrop-blur-sm">
          {{ t('menu.soldOut') }}
        </span>
      </div>
      <div
        v-else-if="product.stock <= 5"
        class="absolute top-3 left-3 bg-amber-500 text-white text-xs font-black px-3 py-1 rounded-full shadow"
      >
        {{ t('menu.lowStock', { count: product.stock }) }}
      </div>
    </div>

    <div class="flex flex-col gap-3 p-4 flex-1">
      <h3 class="text-lg font-bold text-[#1a202c] leading-tight line-clamp-2">
        {{ productName }}
      </h3>

      <div class="flex items-end justify-between mt-auto gap-2">
        <strong class="text-2xl font-black text-[#ffbc0d] drop-shadow-sm">
          {{ formatCurrency(product.price) }}
        </strong>

        <button
          class="bg-[#da291c] hover:bg-[#b82216] active:bg-[#a31e13] text-white font-bold px-5 py-3 rounded-2xl
                 transition-colors duration-200 text-sm flex items-center gap-2 shadow-md
                 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-[#da291c]"
          :disabled="product.stock === 0"
          @click="emit('addToCart', product)"
        >
          <span class="text-lg leading-none mr-1">+</span>
          {{ t('menu.addToCart') }}
        </button>
      </div>
    </div>
  </article>
</template>
