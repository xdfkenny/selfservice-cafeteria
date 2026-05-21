<template>
  <div
    ref="cartItemRef"
    class="cart-item relative overflow-hidden rounded-xl bg-surface touch-pan-y"
    :class="{ 'translate-x-[-80px]': isSwiped }"
    @touchstart="handleTouchStart"
    @touchmove="handleTouchMove"
    @touchend="handleTouchEnd"
    @mousedown="handleMouseDown"
  >
    <!-- Swipe reveal background -->
    <div
      class="absolute right-0 top-0 bottom-0 w-20 bg-danger flex items-center justify-center cursor-pointer"
      @click="handleRemove"
    >
      <el-icon class="text-white text-2xl"><Delete /></el-icon>
    </div>

    <!-- Main content -->
    <div class="relative bg-surface p-4 flex items-center gap-4 transition-transform duration-200"
      :style="{ transform: `translateX(${swipeOffset}px)` }"
    >
      <NuxtImg
        :src="item.product.image"
        :alt="item.product.name"
        class="w-20 h-20 rounded-lg object-cover bg-gray-100 flex-shrink-0"
        loading="lazy"
      />

      <div class="flex-1 min-w-0">
        <h4 class="text-lg font-bold truncate">{{ item.product.name }}</h4>
        <div v-if="item.portionSize" class="text-sm text-gray-500">
          {{ $t(item.portionSize) }}
        </div>
        <div v-if="item.customizations.length > 0" class="text-sm text-gray-500">
          {{ item.customizations.join(', ') }}
        </div>
      </div>

      <div class="flex items-center gap-3">
        <QuantityStepper
          v-model="quantity"
          :min="1"
          :max="item.product.stock"
          @change="handleQuantityChange"
        />

        <PriceTag
          :price="itemPrice"
          size="md"
          class="min-w-[100px] text-right"
        />

        <KioskButton
          variant="ghost"
          custom-class="text-danger hover:bg-danger/10"
          @click="handleRemove"
        >
          <el-icon class="text-xl"><Delete /></el-icon>
        </KioskButton>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Delete } from '@element-plus/icons-vue'
import type { CartItem } from '../../../shared/types'

interface Props {
  item: CartItem
  swipeThreshold?: number
}

const props = withDefaults(defineProps<Props>(), {
  swipeThreshold: 80
})

const emit = defineEmits<{
  remove: [productId: string]
  quantityChange: [productId: string, quantity: number]
}>()

const cartStore = useCartStore()
const cartItemRef = ref<HTMLElement | null>(null)

const swipeOffset = ref(0)
const isSwiped = ref(false)
const startX = ref(0)
const currentX = ref(0)
const isDragging = ref(false)

const quantity = computed({
  get: () => props.item.quantity,
  set: (val) => {
    cartStore.updateQuantity(props.item.product.id, val)
  }
})

const itemPrice = computed(() => {
  let price = props.item.product.price
  const portion = props.item.product.portionSizes?.find(p => p.name === props.item.portionSize)
  if (portion) {
    price *= (1 + portion.priceModifier)
  }
  for (const cust of props.item.customizations) {
    const opt = props.item.product.customizations?.find(c => c.name === cust)
    if (opt) {
      price += opt.priceModifier
    }
  }
  return price * props.item.quantity
})

function handleTouchStart(e: TouchEvent) {
  startX.value = e.touches[0].clientX
  currentX.value = startX.value
  isDragging.value = true
}

function handleTouchMove(e: TouchEvent) {
  if (!isDragging.value) return
  currentX.value = e.touches[0].clientX
  const diff = currentX.value - startX.value
  if (diff < 0) {
    swipeOffset.value = Math.max(-props.swipeThreshold, diff)
  }
}

function handleTouchEnd() {
  isDragging.value = false
  if (swipeOffset.value < -props.swipeThreshold / 2) {
    swipeOffset.value = -props.swipeThreshold
    isSwiped.value = true
  } else {
    swipeOffset.value = 0
    isSwiped.value = false
  }
}

function handleMouseDown(e: MouseEvent) {
  startX.value = e.clientX
  currentX.value = startX.value
  isDragging.value = true

  const handleMouseMove = (moveEvent: MouseEvent) => {
    if (!isDragging.value) return
    currentX.value = moveEvent.clientX
    const diff = currentX.value - startX.value
    if (diff < 0) {
      swipeOffset.value = Math.max(-props.swipeThreshold, diff)
    }
  }

  const handleMouseUp = () => {
    isDragging.value = false
    if (swipeOffset.value < -props.swipeThreshold / 2) {
      swipeOffset.value = -props.swipeThreshold
      isSwiped.value = true
    } else {
      swipeOffset.value = 0
      isSwiped.value = false
    }
    document.removeEventListener('mousemove', handleMouseMove)
    document.removeEventListener('mouseup', handleMouseUp)
  }

  document.addEventListener('mousemove', handleMouseMove)
  document.addEventListener('mouseup', handleMouseUp)
}

function handleRemove() {
  emit('remove', props.item.product.id)
  cartStore.removeFromCart(props.item.product.id)
  swipeOffset.value = 0
  isSwiped.value = false
}

function handleQuantityChange(newQuantity: number) {
  emit('quantityChange', props.item.product.id, newQuantity)
}
</script>

<style scoped>
.cart-item {
  user-select: none;
  -webkit-user-select: none;
}

.touch-pan-y {
  touch-action: pan-y;
}
</style>
