<template>
  <div class="category-nav w-full bg-surface border-b border-border">
    <swiper
      :slides-per-view="'auto'"
      :space-between="16"
      :free-mode="true"
      class="px-4 py-3"
    >
      <swiper-slide
        v-for="category in categories"
        :key="category.value"
        class="!w-auto"
      >
        <button
          class="category-tab relative px-6 py-3 text-lg font-bold whitespace-nowrap transition-all rounded-xl"
          :class="{
            'text-primary bg-primary/10': activeCategory === category.value,
            'text-text/70 hover:text-text hover:bg-background': activeCategory !== category.value
          }"
          @click="selectCategory(category.value)"
        >
          {{ category.label }}
          <span
            v-if="activeCategory === category.value"
            class="active-underline absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-primary rounded-full"
          />
        </button>
      </swiper-slide>
    </swiper>
  </div>
</template>

<script setup lang="ts">
import { Swiper, SwiperSlide } from 'swiper/vue'
import { FreeMode } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/free-mode'

const props = defineProps<{
  activeCategory: string
}>()

const emit = defineEmits<{
  select: [category: string]
}>()

const { t } = useI18n()

const categories = [
  { value: 'hot-meals', label: t('hotMeals') },
  { value: 'cold-meals', label: t('coldMeals') },
  { value: 'snacks', label: t('snacks') },
  { value: 'beverages', label: t('beverages') },
  { value: 'desserts', label: t('desserts') },
  { value: 'specials', label: t('specials') }
]

const modules = [FreeMode]

function selectCategory(category: string) {
  emit('select', category)
}
</script>

<style scoped>
.category-nav {
  overflow: hidden;
}

.active-underline {
  animation: slideIn 0.3s ease-out;
}

@keyframes slideIn {
  from {
    width: 0;
    opacity: 0;
  }
  to {
    width: 2rem;
    opacity: 1;
  }
}

.category-tab {
  min-height: 48px;
}
</style>
