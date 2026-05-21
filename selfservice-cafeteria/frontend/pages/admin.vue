<template>
  <KioskLayout>
    <div class="kiosk-container py-8 space-y-8">
      <!-- Header -->
      <div class="flex items-center justify-between">
        <h1 class="text-4xl font-bold text-primary">{{ $t('staffLogin') }}</h1>
        <NuxtLink to="/home">
          <KioskButton variant="primary">
            <el-icon class="mr-2"><ArrowLeft /></el-icon>
            {{ $t('back') }}
          </KioskButton>
        </NuxtLink>
      </div>

      <!-- Stats Cards -->
      <div class="grid grid-cols-3 gap-6">
        <el-card shadow="always">
          <template #header>
            <h2 class="text-xl font-bold text-primary">{{ $t('todaySales') }}</h2>
          </template>
          
          <el-statistic
            :value="todaySales"
            :precision="0"
            class="sales-stat"
            :value-style="{ color: '#67c23a', fontSize: '2.5rem', fontWeight: '700' }"
          >
            <template #prefix>
              <span class="text-xl mr-1">{{ symbol }}</span>
            </template>
          </el-statistic>
          
          <p class="text-muted mt-2">{{ todayOrders }} {{ $t('orders') }}</p>
        </el-card>

        <el-card shadow="always">
          <template #header>
            <h2 class="text-xl font-bold text-primary">{{ $t('pendingOrders') }}</h2>
          </template>
          
          <el-statistic
            :value="pendingOrders.length"
            class="pending-stat"
            :value-style="{ color: '#e6a23c', fontSize: '2.5rem', fontWeight: '700' }"
          />
          
          <p class="text-muted mt-2">{{ $t('preparing') }}</p>
        </el-card>

        <el-card shadow="always">
          <template #header>
            <h2 class="text-xl font-bold text-primary">{{ $t('lowStock') }}</h2>
          </template>
          
          <el-statistic
            :value="lowStockItems.length"
            class="stock-stat"
            :value-style="{ color: '#f56c6c', fontSize: '2.5rem', fontWeight: '700' }"
          />
          
          <p class="text-muted mt-2">{{ $t('itemsNeedRestock') }}</p>
        </el-card>
      </div>

      <!-- Sales Overview -->
      <el-card shadow="always">
        <template #header>
          <h2 class="text-xl font-bold text-primary">{{ $t('todaySales') }}</h2>
        </template>
        
        <div class="grid grid-cols-4 gap-4">
          <div
            v-for="(hour, i) in hourlySales"
            :key="i"
            class="text-center p-4 bg-gray-50 rounded-xl"
          >
            <p class="text-sm text-text/60 mb-1">{{ hour.label }}</p>
            <p class="text-xl font-bold text-primary">{{ symbol }} {{ hour.value.toLocaleString() }}</p>
            <el-progress
              :percentage="Math.round((hour.value / maxHourlySales) * 100)"
              :stroke-width="8"
              :show-text="false"
              class="mt-2"
            />
          </div>
        </div>
      </el-card>

      <!-- Low Stock + Pending Orders Grid -->
      <div class="grid grid-cols-2 gap-6">
        <!-- Low Stock Items -->
        <el-card shadow="always">
          <template #header>
            <h2 class="text-xl font-bold text-primary">{{ $t('lowStock') }}</h2>
          </template>
          
          <el-empty v-if="lowStockItems.length === 0" :description="$t('noProductsFound')" />
          
          <div v-else class="space-y-3">
            <div
              v-for="item in lowStockItems"
              :key="item.id"
              class="flex items-center justify-between bg-surface rounded-xl p-4"
            >
              <div>
                <p class="font-bold">{{ item.name }}</p>
                <p class="text-sm text-muted">{{ $t('stock') }}: {{ item.stock }}</p>
              </div>
              <KioskButton variant="primary" size="default" @click="restockItem(item)">
                {{ $t('restock') }}
              </KioskButton>
            </div>
          </div>
        </el-card>

        <!-- Pending Orders Table -->
        <el-card shadow="always">
          <template #header>
            <h2 class="text-xl font-bold text-primary">{{ $t('pendingOrders') }}</h2>
          </template>
          
          <el-empty v-if="pendingOrders.length === 0" :description="$t('noProductsFound')" />
          
          <el-table v-else :data="pendingOrders.slice(0, 10)" style="width: 100%">
            <el-table-column prop="orderNumber" :label="$t('orderNumber')" />
            <el-table-column :label="$t('total')">
              <template #default="{ row }">
                <PriceTag :price="row.total" size="sm" />
              </template>
            </el-table-column>
            
            <el-table-column :label="$t('status')">
              <template #default="{ row }">
                <el-tag :type="getStatusType(row.status)" round>
                  {{ row.status }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </div>

      <!-- Action Buttons -->
      <div class="grid grid-cols-2 gap-6">
        <KioskButton variant="primary" class="!py-8 !text-xl" @click="showAnalytics = true">
          <el-icon class="mr-2"><TrendCharts /></el-icon>
          {{ $t('viewAnalytics') }}
        </KioskButton>

        <KioskButton variant="secondary" class="!py-8 !text-xl" @click="showUnlockModal = true">
          <el-icon class="mr-2"><Unlock /></el-icon>
          {{ $t('unlockAccount') }}
        </KioskButton>
      </div>
    </div>

    <!-- Unlock Accounts Modal -->
    <el-dialog
      v-model="showUnlockModal"
      :title="$t('unlockAccount')"
      width="600px"
      align-center
      destroy-on-close
    >
      <p class="text-muted mb-4">Select a locked account to unlock:</p>
      
      <div class="space-y-2 max-h-64 overflow-y-auto">
        <div
          v-for="user in lockedUsers"
          :key="user.id"
          class="flex items-center justify-between bg-surface rounded-xl p-4"
        >
          <div class="flex items-center gap-3">
            <el-avatar :src="user.photo" :size="40">
              <el-icon><UserFilled /></el-icon>
            </el-avatar>
            <div>
              <p class="font-bold">{{ user.name }}</p>
              <p class="text-sm text-muted">{{ user.grade }}</p>
            </div>
          </div>
          
          <KioskButton variant="primary" size="default" @click="unlockUser(user.id)">
            {{ $t('unlock') }}
          </KioskButton>
        </div>
        
        <el-empty v-if="lockedUsers.length === 0" description="No locked accounts" />
      </div>
    </el-dialog>

    <!-- Analytics Modal -->
    <el-dialog
      v-model="showAnalytics"
      :title="$t('viewAnalytics')"
      width="600px"
      align-center
      destroy-on-close
    >
      <div class="space-y-4">
        <el-descriptions border>
          <el-descriptions-item :label="$t('topProduct')">{{ topProduct.name }}</el-descriptions-item>
          <el-descriptions-item :label="$t('avgOrderValue')">
            <PriceTag :price="avgOrderValue" size="sm" />
          </el-descriptions-item>
          <el-descriptions-item :label="$t('totalStudents')">{{ totalStudents }}</el-descriptions-item>
          <el-descriptions-item :label="$t('satisfaction')">
            <el-rate v-model="satisfaction" disabled show-score />
          </el-descriptions-item>
        </el-descriptions>
      </div>
    </el-dialog>
  </KioskLayout>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import {
  ArrowLeft, UserFilled, TrendCharts, Unlock
} from '@element-plus/icons-vue'
import KioskLayout from '~/components/templates/KioskLayout.vue'
import type { Product, Order, User } from '../../shared/types'

definePageMeta({ middleware: ['auth', 'staff'], title: 'admin' })

const { t } = useI18n()
const { symbol } = useCurrency()
const uiStore = useUiStore()

const todaySales = ref(0)
const todayOrders = ref(0)
const lowStockItems = ref<Product[]>([])
const pendingOrders = ref<Order[]>([])
const lockedUsers = ref<User[]>([])
const showUnlockModal = ref(false)
const showAnalytics = ref(false)

const topProduct = ref({ name: 'Chicken Rice Bowl' })
const avgOrderValue = ref(0)
const totalStudents = ref(0)
const satisfaction = ref(4.2)

const hourlySales = ref<Array<{ label: string; value: number }>>([])
const maxHourlySales = computed(() => Math.max(...hourlySales.value.map(h => h.value), 1))

onMounted(async () => {
  const { MOCK_PRODUCTS, MOCK_ORDERS, MOCK_USERS } = await import('../../backend-local/mocks/data')

  todaySales.value = MOCK_ORDERS
    .filter((o: Order) => new Date(o.createdAt).toDateString() === new Date().toDateString())
    .reduce((sum: number, o: Order) => sum + o.total, 0)

  todayOrders.value = MOCK_ORDERS.filter(
    (o: Order) => new Date(o.createdAt).toDateString() === new Date().toDateString()
  ).length

  lowStockItems.value = MOCK_PRODUCTS.filter((p: Product) => p.stock < 10)
  pendingOrders.value = MOCK_ORDERS.filter((o: Order) => o.status === 'pending' || o.status === 'preparing')
  lockedUsers.value = MOCK_USERS.slice(0, 3)

  avgOrderValue.value = Math.round(
    MOCK_ORDERS.reduce((sum: number, o: Order) => sum + o.total, 0) / MOCK_ORDERS.length
  )
  totalStudents.value = new Set(MOCK_ORDERS.map((o: Order) => o.userId)).size

  // Generate hourly sales data
  hourlySales.value = Array.from({ length: 8 }, (_, i) => ({
    label: `${i + 7}:00`,
    value: Math.floor(Math.random() * 5000) + 1000
  }))
})

function getStatusType(status: string) {
  switch (status) {
    case 'pending': return 'warning'
    case 'preparing': return 'primary'
    case 'ready': return 'success'
    case 'completed': return 'info'
    case 'cancelled': return 'danger'
    default: return 'info'
  }
}

function restockItem(item: Product) {
  item.stock += 50
  uiStore.showToast(t('restocked', { name: item.name }), 'success')
}

function unlockUser(userId: string) {
  lockedUsers.value = lockedUsers.value.filter(u => u.id !== userId)
  uiStore.showToast(t('accountUnlocked'), 'success')
}
</script>
