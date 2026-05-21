<template>
  <CheckoutLayout>
    <div class="max-w-2xl mx-auto space-y-6">
      <!-- Steps Indicator -->
      <el-steps :active="currentStep" finish-status="success" class="mb-8">
        <el-step :title="$t('yourCart')" />
        <el-step :title="$t('reverify')" />
        <el-step :title="$t('payNow')" />
      </el-steps>

      <!-- Order Summary -->
      <el-card shadow="always">
        <template #header>
          <div class="flex items-center justify-between">
            <h2 class="text-2xl font-bold">{{ $t('yourCart') }}</h2>
            <el-tag v-if="cartStore.itemCount > 0" type="primary" size="large" round>
              {{ cartStore.itemCount }} {{ $t('quantity') }}
            </el-tag>
          </div>
        </template>

        <el-empty v-if="cartStore.items.length === 0" :description="$t('cartEmpty')">
          <template #image>
            <el-icon :size="80" class="text-gray-300"><ShoppingCart /></el-icon>
          </template>
        </el-empty>

        <div v-else class="space-y-4">
          <div
            v-for="item in cartStore.items"
            :key="item.product.id"
            class="flex items-center justify-between py-4 border-b border-border last:border-0"
          >
            <div class="flex items-center gap-4">
              <img
                :src="item.product.image"
                class="w-16 h-16 rounded-lg object-cover bg-muted"
              />
              <div>
                <p class="text-lg font-bold">{{ item.product.name }}</p>
                <el-tag size="small" type="info">{{ $t('quantity') }}: {{ item.quantity }}</el-tag>
              </div>
            </div>
            <PriceTag :price="item.product.price * item.quantity" size="md" />
          </div>

          <el-divider />

          <div class="flex justify-between items-center">
            <div class="space-y-1">
              <p class="text-text/60">{{ $t('calories') }}: {{ cartStore.totalCalories }}</p>
            </div>
            <div class="text-right">
              <p class="text-sm text-text/60">{{ $t('total') }}</p>
              <PriceTag :price="cartStore.subtotal" size="xl" />
            </div>
          </div>
        </div>
      </el-card>

      <!-- Re-verification -->
      <el-card v-if="cartStore.items.length > 0" shadow="always">
        <template #header>
          <h2 class="text-2xl font-bold">{{ $t('reverify') }}</h2>
        </template>

        <!-- Mini Face Scan -->
        <div v-if="!faceVerified" class="mb-6">
          <p class="text-lg mb-4">{{ $t('faceScan') }}</p>
          <div class="flex items-center gap-4">
            <el-button
              type="primary"
              size="large"
              class="!text-lg"
              :loading="isScanning"
              @click="startMiniFaceScan"
            >
              <el-icon class="mr-2"><Camera /></el-icon>
              {{ isScanning ? $t('scanning') : $t('scanYourFace') }}
            </el-button>
          </div>
        </div>

        <!-- Mini PIN Entry -->
        <div v-if="faceVerified && !pinVerified">
          <p class="text-lg mb-4">{{ $t('enterPin') }}</p>
          
          <div class="flex justify-center gap-3 mb-6">
            <div
              v-for="i in 6"
              :key="i"
              class="w-4 h-4 rounded-full border-2 border-primary transition-all"
              :class="pin.length >= i ? 'bg-primary' : 'bg-transparent'"
            />
          </div>

          <div class="grid grid-cols-3 gap-4 mb-4">
            <KioskButton
              v-for="num in ['1','2','3','4','5','6','7','8','9']"
              :key="num"
              variant="ghost"
              custom-class="!text-2xl !py-4"
              @click="addDigit(num)"
            >
              {{ num }}
            </KioskButton>

            <KioskButton variant="danger" custom-class="!text-lg !py-4" @click="clearPin">
              {{ $t('clear') }}
            </KioskButton>

            <KioskButton variant="ghost" custom-class="!text-2xl !py-4" @click="addDigit('0')">
              0
            </KioskButton>

            <KioskButton variant="secondary" custom-class="!text-lg !py-4" @click="removeDigit">
              <el-icon><Back /></el-icon>
            </KioskButton>
          </div>

          <KioskButton
            variant="primary"
            class="w-full"
            :disabled="pin.length < 4"
            @click="verifyPin"
          >
            {{ $t('verify') }}
          </KioskButton>
        </div>

        <!-- Verified Status -->
        <div v-if="faceVerified && pinVerified" class="text-center py-4">
          <el-result
            icon="success"
            :title="$t('success')"
            class="!p-0"
          >
            <template #icon>
              <el-icon :size="48" class="text-success"><CircleCheckFilled /></el-icon>
            </template>
          </el-result>
        </div>
      </el-card>

      <!-- Payment -->
      <div v-if="cartStore.items.length > 0 && faceVerified && pinVerified">
        <SplitPaymentPanel
          v-if="needsSplitPayment"
          @success="handlePaymentSuccess"
        />
        <KioskButton
          v-else
          variant="primary"
          class="w-full !text-xl !py-6"
          :loading="isProcessing"
          :disabled="isProcessing"
          @click="processPayment"
        >
          <el-icon v-if="!isProcessing" class="mr-2"><Wallet /></el-icon>
          {{ isProcessing ? $t('loading') : $t('payNow') }}
        </KioskButton>
      </div>

        <!-- Processing Overlay -->
      <el-dialog
        v-model="showProcessing"
        :show-close="false"
        :close-on-click-modal="false"
        :close-on-press-escape="false"
        width="400px"
        align-center
      >
        <div v-loading="true" :element-loading-text="$t('loading')" class="text-center py-8">
          <p class="text-xl font-bold mt-8">{{ $t('loading') }}</p>
        </div>
      </el-dialog>
    </div>
  </CheckoutLayout>
</template>

<script setup lang="ts">
import {
  ShoppingCart, Camera, Back, CircleCheckFilled, Wallet
} from '@element-plus/icons-vue'
import CheckoutLayout from '~/components/templates/CheckoutLayout.vue'
import { useAnimations } from '~/composables/useAnimations'
import confetti from 'canvas-confetti'

definePageMeta({ middleware: 'auth', title: 'confirmPayment' })

const cartStore = useCartStore()
const userStore = useUserStore()
const paymentService = usePaymentService()
const uiStore = useUiStore()
const authStore = useAuthStore()
const router = useRouter()
const { t } = useI18n()
const { animateSuccess } = useAnimations()

const pin = ref('')
const isProcessing = ref(false)
const showProcessing = ref(false)
const faceVerified = ref(false)
const pinVerified = ref(false)
const currentStep = computed(() => {
  if (pinVerified.value) return 3
  if (faceVerified.value) return 2
  return 1
})
const isScanning = ref(false)
const needsSplitPayment = computed(() => userStore.balance < cartStore.subtotal)

function addDigit(digit: string) {
  if (pin.value.length < 6) {
    pin.value += digit
  }
}

function removeDigit() {
  pin.value = pin.value.slice(0, -1)
}

function clearPin() {
  pin.value = ''
}

async function startMiniFaceScan() {
  isScanning.value = true
  await new Promise(resolve => setTimeout(resolve, 1500))
  isScanning.value = false
  faceVerified.value = true
}

async function verifyPin() {
  const pinValid = await paymentService.verifyPIN(pin.value)
  if (!pinValid) {
    pin.value = ''
    uiStore.showToast('invalidPin', 'error')
    return
  }
  pinVerified.value = true
}

function handlePaymentSuccess(order: any) {
  confetti({
    particleCount: 150,
    spread: 70,
    origin: { y: 0.8 },
    colors: ['#1a365d', '#ed8936', '#48bb78']
  })
  if (order?.id) {
    router.push(`/receipt/${order.id}`)
  } else {
    uiStore.showToast('paymentSuccessNoReceipt', 'success')
    router.push('/home')
  }
}

async function processPayment() {
  isProcessing.value = true
  showProcessing.value = true

  const result = await paymentService.processPayment()

  isProcessing.value = false
  showProcessing.value = false

  if (result.success) {
    handlePaymentSuccess(result.order)
  } else {
    uiStore.showToast('paymentFailed', 'error')
  }
}
</script>
