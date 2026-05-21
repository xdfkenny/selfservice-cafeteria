<template>
  <el-card shadow="always">
    <template #header>
      <h2 class="text-2xl font-bold">{{ $t('splitPayment') }}</h2>
    </template>

    <div class="space-y-6">
      <el-alert
        :title="$t('insufficientBalance')"
        type="warning"
        :closable="false"
        show-icon
        class="mb-4"
      />

      <div class="flex justify-between items-center">
        <span class="text-lg">{{ $t('yourBalance') }}</span>
        <span class="text-lg font-bold">{{ formatPrice(userStore.balance) }}</span>
      </div>

      <div class="flex justify-between items-center">
        <span class="text-lg">{{ $t('cartTotal') }}</span>
        <span class="text-lg font-bold">{{ formatPrice(cartStore.subtotal) }}</span>
      </div>

      <el-divider />

      <div>
        <p class="text-lg mb-2">{{ $t('payFromBalance') }}</p>
        <el-slider
          v-model="balanceAmount"
          :max="maxBalanceAmount"
          :step="1"
          show-input
        />
        <div class="flex justify-between text-sm text-text/60 mt-2">
          <span>{{ formatPrice(0) }}</span>
          <span>{{ formatPrice(maxBalanceAmount) }}</span>
        </div>
      </div>

      <div class="bg-surface rounded-xl p-4 space-y-3">
        <div class="flex justify-between items-center">
          <span class="text-lg">{{ $t('balancePayment') }}</span>
          <span class="text-lg font-bold text-primary">{{ formatPrice(balanceAmount) }}</span>
        </div>
        <div class="flex justify-between items-center">
          <span class="text-lg">{{ $t('payAtCounter') }}</span>
          <span class="text-lg font-bold text-warning">{{ formatPrice(cashAmount) }}</span>
        </div>
        <el-divider class="my-2" />
        <div class="flex justify-between items-center font-bold text-xl">
          <span>{{ $t('total') }}</span>
          <span>{{ formatPrice(cartStore.subtotal) }}</span>
        </div>
      </div>

      <div>
        <div class="flex justify-between items-center mb-1">
          <span class="text-sm text-text/70">{{ $t('balanceUsage') }}</span>
          <span class="text-sm font-bold">{{ usagePercentage }}%</span>
        </div>
        <el-progress
          :percentage="usagePercentage"
          :color="progressColors"
          :stroke-width="12"
        />
      </div>

      <KioskButton
        variant="primary"
        class="w-full !text-xl !py-6"
        :loading="isProcessing"
        @click="confirm"
      >
        {{ $t('confirmSplitPayment') }}
      </KioskButton>
    </div>
  </el-card>
</template>

<script setup lang="ts">
const emit = defineEmits<{
  success: [order: any]
}>()

const cartStore = useCartStore()
const userStore = useUserStore()
const paymentService = usePaymentService()
const { formatPrice } = useCurrency()
const { t } = useI18n()

const balanceAmount = ref(Math.min(userStore.balance, cartStore.subtotal))
const isProcessing = ref(false)

const maxBalanceAmount = computed(() => Math.min(userStore.balance, cartStore.subtotal))
const cashAmount = computed(() => cartStore.subtotal - balanceAmount.value)

const usagePercentage = computed(() => {
  if (userStore.balance === 0) return 0
  return Math.round((balanceAmount.value / userStore.balance) * 100)
})

const progressColors = [
  { color: '#67c23a', percentage: 50 },
  { color: '#e6a23c', percentage: 80 },
  { color: '#f56c6c', percentage: 100 }
]

async function confirm() {
  isProcessing.value = true
  const result = await paymentService.processSplitPayment(balanceAmount.value, cashAmount.value)
  isProcessing.value = false
  if (result.success) {
    emit('success', result.order)
  }
}
</script>
