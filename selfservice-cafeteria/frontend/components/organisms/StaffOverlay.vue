<template>
  <div
    v-if="isVisible"
    class="staff-overlay fixed inset-0 bg-black/90 z-[100] flex flex-col"
  >
    <div v-if="!isAuthenticated" class="flex-1 flex items-center justify-center">
      <div class="bg-surface rounded-2xl p-8 max-w-sm w-full mx-4">
        <h2 class="text-2xl font-bold text-primary mb-4">{{ $t('staffLogin') }}</h2>
        <p class="text-muted mb-6">{{ $t('enterStaffPin') }}</p>

        <el-input
          v-model="staffPin"
          type="password"
          maxlength="6"
          size="large"
          class="mb-4"
          :placeholder="$t('pinPlaceholder')"
          @keyup.enter="verifyStaffPin"
        >
          <template #prefix>
            <span class="mr-2">🔒</span>
          </template>
        </el-input>

        <p v-if="pinError" class="text-danger text-sm mb-4">{{ pinError }}</p>

        <div class="flex gap-3">
          <el-button
            type="primary"
            class="flex-1"
            size="large"
            :loading="isVerifying"
            @click="verifyStaffPin"
          >
            {{ $t('verify') }}
          </el-button>
          <el-button
            class="flex-1"
            size="large"
            @click="closeOverlay"
          >
            {{ $t('cancel') }}
          </el-button>
        </div>
      </div>
    </div>

    <div v-else class="flex-1 flex flex-col p-6 overflow-hidden">
      <div class="staff-header flex items-center justify-between mb-6">
        <h1 class="text-2xl font-bold text-white">{{ $t('staffDashboard') }}</h1>
        <el-button type="danger" size="large" @click="closeOverlay">
          {{ $t('exit') }}
        </el-button>
      </div>

      <div class="dashboard-grid grid grid-cols-3 gap-4 mb-6">
        <div class="stat-card bg-surface rounded-xl p-4">
          <p class="text-sm text-text/60">{{ $t('todaysSales') }}</p>
          <p class="text-2xl font-bold text-primary">{{ formatPrice(todaysSales) }}</p>
        </div>
        <div class="stat-card bg-surface rounded-xl p-4">
          <p class="text-sm text-text/60">{{ $t('queueLength') }}</p>
          <p class="text-2xl font-bold text-secondary">{{ queueLength }}</p>
        </div>
        <div class="stat-card bg-surface rounded-xl p-4">
          <p class="text-sm text-text/60">{{ $t('ordersToday') }}</p>
          <p class="text-2xl font-bold text-success">{{ ordersToday }}</p>
        </div>
      </div>

      <div class="flex-1 grid grid-cols-2 gap-6 min-h-0">
        <div class="chart-section bg-surface rounded-xl p-4 overflow-hidden">
          <h3 class="text-lg font-bold mb-4">{{ $t('salesChart') }}</h3>
          <div class="h-64">
            <DoughnutChart
              v-if="chartData"
              :chart-data="chartData"
              :options="chartOptions"
            />
          </div>
        </div>

        <div class="alerts-section bg-surface rounded-xl p-4 overflow-hidden flex flex-col">
          <h3 class="text-lg font-bold mb-4">{{ $t('lowStockAlerts') }}</h3>
          <div class="flex-1 overflow-y-auto">
            <el-table
              v-if="lowStockItems.length > 0"
              :data="lowStockItems"
              size="small"
              class="w-full"
            >
              <el-table-column prop="name" :label="$t('product')" />
              <el-table-column prop="stock" :label="$t('stock')" width="100">
                <template #default="{ row }">
                  <el-tag
                    :type="row.stock === 0 ? 'danger' : 'warning'"
                    size="small"
                  >
                    {{ row.stock }}
                  </el-tag>
                </template>
              </el-table-column>
            </el-table>
            <el-empty v-else :description="$t('noLowStock')" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { DoughnutChart } from 'vue-chart-3'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'
import type { Product } from '../../shared/types'

ChartJS.register(ArcElement, Tooltip, Legend)

const productStore = useProductStore()
const orderStore = useOrderStore()
const uiStore = useUiStore()
const { formatPrice } = useCurrency()

const isVisible = ref(false)
const isAuthenticated = ref(false)
const staffPin = ref('')
const pinError = ref('')
const isVerifying = ref(false)

const todaysSales = ref(2450)
const queueLength = ref(12)
const ordersToday = ref(48)

const lowStockItems = computed(() =>
  productStore.products.filter(p => p.stock <= 5)
)

const chartData = computed(() => ({
  labels: ['Hot Meals', 'Cold Meals', 'Snacks', 'Beverages', 'Desserts'],
  datasets: [
    {
      data: [35, 20, 15, 20, 10],
      backgroundColor: ['#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#909399']
    }
  ]
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'bottom' as const
    }
  }
}

let touchCount = 0
let lastTouchTime = 0

function handleTouch(e: TouchEvent) {
  if (e.touches.length === 3) {
    const now = Date.now()
    if (now - lastTouchTime < 500) {
      touchCount++
      if (touchCount >= 3) {
        openOverlay()
        touchCount = 0
      }
    } else {
      touchCount = 1
    }
    lastTouchTime = now
  }
}

function openOverlay() {
  isVisible.value = true
  isAuthenticated.value = false
  staffPin.value = ''
  pinError.value = ''
}

function closeOverlay() {
  isVisible.value = false
  isAuthenticated.value = false
}

async function verifyStaffPin() {
  if (staffPin.value.length < 4) {
    pinError.value = 'PIN must be at least 4 digits'
    return
  }

  isVerifying.value = true
  pinError.value = ''

  await new Promise(resolve => setTimeout(resolve, 500))

  if (staffPin.value === '9999') {
    isAuthenticated.value = true
    uiStore.showToast('Staff access granted', 'success')
  } else {
    pinError.value = 'Invalid staff PIN'
    uiStore.showToast('Invalid staff PIN', 'error')
  }

  isVerifying.value = false
}

onMounted(() => {
  window.addEventListener('touchstart', handleTouch)
})

onUnmounted(() => {
  window.removeEventListener('touchstart', handleTouch)
})

defineExpose({
  openOverlay
})
</script>

<style scoped>
.stat-card {
  transition: transform 0.2s;
}

.stat-card:hover {
  transform: translateY(-2px);
}
</style>
