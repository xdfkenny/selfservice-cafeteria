<template>
  <div ref="receiptRef" class="receipt-view bg-white text-black p-8 max-w-md mx-auto">
    <div class="receipt-header text-center mb-6">
      <div class="w-24 h-24 mx-auto mb-4 bg-gray-200 rounded-full flex items-center justify-center text-4xl">🏫</div>
      <h1 class="text-xl font-bold">Cafetines Meriandes</h1>
      <p class="text-sm text-gray-600">{{ $t('schoolCafeteria') }}</p>
    </div>

    <div v-if="order" class="receipt-body">
      <div class="order-number text-center mb-6 py-4 border-y border-dashed border-gray-300">
        <p class="text-sm text-gray-600 mb-1">{{ $t('orderNumber') }}</p>
        <p class="text-5xl font-bold text-primary">{{ order.orderNumber }}</p>
      </div>

      <div class="qr-section flex flex-col items-center mb-6">
        <QrcodeVue
          :value="qrValue"
          :size="120"
          level="M"
          class="mb-2"
        />
        <canvas ref="barcodeRef" class="mb-2" />
      </div>

      <div class="items-list mb-6">
        <div
          v-for="item in order.items"
          :key="item.product.id"
          class="item-row flex justify-between py-2 border-b border-gray-100"
        >
          <div class="item-info">
            <p class="font-bold">{{ item.product.name }}</p>
            <p v-if="item.portionSize" class="text-sm text-gray-600">{{ item.portionSize }}</p>
            <p class="text-sm">x{{ item.quantity }}</p>
          </div>
          <div class="item-price text-right">
            <p class="font-bold">{{ formatPrice(item.product.price * item.quantity) }}</p>
          </div>
        </div>
      </div>

      <div class="totals space-y-2 mb-6 pt-4 border-t-2 border-dashed border-gray-300">
        <div class="flex justify-between">
          <span>{{ $t('subtotal') }}</span>
          <span class="font-bold">{{ formatPrice(order.total) }}</span>
        </div>
        <div class="flex justify-between text-lg font-bold">
          <span>{{ $t('total') }}</span>
          <span>{{ formatPrice(order.total) }}</span>
        </div>
      </div>

      <div class="timestamp text-center text-sm text-gray-600 mb-6">
        <p>{{ formattedDate }}</p>
        <p>{{ $t('thankYou') }}</p>
      </div>
    </div>

    <div v-else class="text-center py-12">
      <el-empty :description="$t('noOrderData')" />
    </div>

    <div class="print-actions flex gap-3 justify-center mt-6 no-print">
      <el-button type="primary" size="large" @click="printReceipt">
        <span class="mr-2">🖨️</span>{{ $t('printReceipt') }}
      </el-button>
      <el-button size="large" @click="$emit('close')">
        {{ $t('close') }}
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import QrcodeVue from 'qrcode.vue'
import JsBarcode from 'jsbarcode'
import type { Order } from '../../shared/types'

const props = defineProps<{
  order?: Order | null
}>()

const emit = defineEmits<{
  close: []
}>()

const { formatPrice } = useCurrency()

const receiptRef = ref<HTMLElement | null>(null)
const barcodeRef = ref<HTMLCanvasElement | null>(null)

const qrValue = computed(() => {
  if (!props.order) return ''
  return JSON.stringify({
    orderId: props.order.id,
    orderNumber: props.order.orderNumber,
    total: props.order.total,
    timestamp: props.order.createdAt
  })
})

const formattedDate = computed(() => {
  if (!props.order) return ''
  return new Date(props.order.createdAt).toLocaleString()
})

watch(() => props.order, (newOrder) => {
  if (newOrder && barcodeRef.value) {
    nextTick(() => {
      JsBarcode(barcodeRef.value!, newOrder.orderNumber, {
        format: 'CODE128',
        width: 2,
        height: 60,
        displayValue: true,
        fontSize: 14
      })
    })
  }
}, { immediate: true })

function printReceipt() {
  window.print()
}
</script>

<style scoped>
.receipt-view {
  font-family: 'Courier New', monospace;
}

@media print {
  .no-print {
    display: none !important;
  }

  .receipt-view {
    max-width: 80mm;
    margin: 0;
    padding: 0;
  }

  body {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
}
</style>
