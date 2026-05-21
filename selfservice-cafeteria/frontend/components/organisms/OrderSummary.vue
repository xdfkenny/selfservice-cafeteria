<template>
  <div class="order-summary w-full max-w-2xl mx-auto p-6">
    <el-steps
      :active="currentStep"
      finish-status="success"
      class="mb-8"
    >
      <el-step :title="$t('cart')" />
      <el-step :title="$t('verify')" />
      <el-step :title="$t('processing')" />
      <el-step :title="$t('done')" />
    </el-steps>

    <div v-if="currentStep === 1" class="review-section">
      <h2 class="text-2xl font-bold mb-6">{{ $t('reviewOrder') }}</h2>

      <div class="items-list space-y-4 mb-6">
        <div
          v-for="item in cartStore.items"
          :key="item.product.id"
          class="item-row flex items-center gap-4 p-4 bg-surface rounded-xl"
        >
          <img
            :src="item.product.image"
            :alt="item.product.name"
            class="w-16 h-16 rounded-lg object-cover"
          />
          <div class="flex-1">
            <p class="font-bold">{{ item.product.name }}</p>
            <p v-if="item.portionSize" class="text-sm text-text/60">{{ item.portionSize }}</p>
            <p class="text-sm">x{{ item.quantity }}</p>
          </div>
          <p class="font-bold">{{ formatPrice(item.product.price * item.quantity) }}</p>
        </div>
      </div>

      <div class="totals space-y-2 mb-6 p-4 bg-surface rounded-xl">
        <div class="flex justify-between">
          <span>{{ $t('subtotal') }}</span>
          <span>{{ formatPrice(cartStore.subtotal) }}</span>
        </div>
        <div class="flex justify-between text-xl font-bold border-t border-border pt-2">
          <span>{{ $t('grandTotal') }}</span>
          <span class="text-primary">{{ formatPrice(cartStore.subtotal) }}</span>
        </div>
      </div>

      <div class="reverification-section bg-warning/10 rounded-xl p-6 mb-6">
        <h3 class="text-lg font-bold mb-4">{{ $t('verifyIdentity') }}</h3>
        <div class="flex gap-4 items-center">
          <div class="face-mini flex items-center gap-3">
            <img
              v-if="authStore.user"
              :src="authStore.user.photo"
              class="w-12 h-12 rounded-full object-cover"
            />
            <div v-else class="w-12 h-12 rounded-full bg-gray-300" />
            <span v-if="authStore.user">{{ authStore.user.name }}</span>
          </div>
          <el-button
            type="primary"
            size="large"
            :loading="isVerifying"
            @click="reverify"
          >
            {{ $t('confirmPin') }}
          </el-button>
        </div>
      </div>

      <div class="actions flex gap-4">
        <el-button size="large" @click="goBack">
          {{ $t('back') }}
        </el-button>
        <el-button
          type="primary"
          size="large"
          :disabled="!isVerified"
          @click="placeOrder"
        >
          {{ $t('placeOrder') }}
        </el-button>
      </div>
    </div>

    <div v-else-if="currentStep === 2" class="processing-section text-center py-12">
      <el-loading
        :fullscreen="false"
        text="Processing your order..."
        class="h-40"
      />
    </div>

    <div v-else-if="currentStep === 3" class="done-section text-center py-12">
      <div class="text-6xl mb-4">✅</div>
      <h2 class="text-3xl font-bold mb-2">{{ $t('orderComplete') }}</h2>
      <p class="text-text/60 mb-6">{{ $t('orderReadyMessage') }}</p>

      <ReceiptView
        v-if="orderStore.currentOrder"
        :order="orderStore.currentOrder"
        @close="finishOrder"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
const cartStore = useCartStore()
const authStore = useAuthStore()
const orderStore = useOrderStore()
const uiStore = useUiStore()
const { formatPrice } = useCurrency()

const currentStep = ref(0)
const isVerifying = ref(false)
const isVerified = ref(false)

onMounted(() => {
  currentStep.value = 0
})

async function reverify() {
  isVerifying.value = true
  try {
    const pin = prompt('Enter PIN to confirm:')
    if (pin) {
      const valid = await authStore.verifyPin(pin)
      isVerified.value = valid
      if (valid) {
        uiStore.showToast('Identity verified', 'success')
      } else {
        uiStore.showToast('Invalid PIN', 'error')
      }
    }
  } finally {
    isVerifying.value = false
  }
}

async function placeOrder() {
  if (!isVerified.value) return

  currentStep.value = 2

  try {
    const order = await orderStore.createOrder({
      userId: authStore.user?.id || '',
      items: cartStore.items,
      total: cartStore.subtotal
    })

    await new Promise(resolve => setTimeout(resolve, 1500))

    currentStep.value = 3
    cartStore.clearCart()
    uiStore.showToast(`Order ${order.orderNumber} placed!`, 'success')
  } catch {
    currentStep.value = 1
    uiStore.showToast('Order failed', 'error')
  }
}

function goBack() {
  navigateTo('/menu')
}

function finishOrder() {
  authStore.logout()
  navigateTo('/')
}
</script>
