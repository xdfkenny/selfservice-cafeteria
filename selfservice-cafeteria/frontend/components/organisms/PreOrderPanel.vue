<template>
  <el-dialog
    v-model="dialogVisible"
    :title="$t('preOrderTitle')"
    width="600px"
    class="pre-order-dialog"
    destroy-on-close
  >
    <div class="space-y-6">
      <!-- Selected Items -->
      <div v-if="items.length > 0" class="space-y-2">
        <h4 class="font-bold text-lg">{{ $t('itemsToPreOrder') }}</h4>
        <div class="max-h-40 overflow-y-auto space-y-2">
          <div
            v-for="item in items"
            :key="item.product.id"
            class="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
          >
            <span class="font-medium">{{ item.product.name }} x{{ item.quantity }}</span>
            <PriceTag :price="item.product.price * item.quantity" size="sm" />
          </div>
        </div>
      </div>

      <el-empty v-else :description="$t('noItemsSelected')" />

      <!-- Date Picker -->
      <div class="space-y-2">
        <label class="font-bold text-lg">{{ $t('selectPickupDate') }}</label>
        <el-date-picker
          v-model="selectedDate"
          type="datetime"
          :placeholder="$t('selectDateTime')"
          class="w-full"
          format="YYYY-MM-DD HH:mm"
          value-format="YYYY-MM-DD HH:mm:ss"
          :disabled-date="disabledDate"
        />
      </div>

      <!-- Period Selector -->
      <div class="space-y-2">
        <label class="font-bold text-lg">{{ $t('selectLunchPeriod') }}</label>
        <el-radio-group v-model="selectedPeriod" class="flex flex-col gap-3">
          <el-radio label="morning" size="large" class="!h-auto">
            <div class="flex flex-col py-1">
              <span class="font-bold">{{ $t('morningPeriod') }}</span>
              <span class="text-sm text-gray-500">10:00 - 11:30</span>
            </div>
          </el-radio>
          <el-radio label="midday" size="large" class="!h-auto">
            <div class="flex flex-col py-1">
              <span class="font-bold">{{ $t('middayPeriod') }}</span>
              <span class="text-sm text-gray-500">11:30 - 13:00</span>
            </div>
          </el-radio>
          <el-radio label="afternoon" size="large" class="!h-auto">
            <div class="flex flex-col py-1">
              <span class="font-bold">{{ $t('afternoonPeriod') }}</span>
              <span class="text-sm text-gray-500">13:00 - 14:30</span>
            </div>
          </el-radio>
        </el-radio-group>
      </div>

      <!-- Estimated Pickup Time -->
      <div v-if="estimatedPickupTime" class="p-4 bg-primary/10 rounded-xl">
        <div class="flex items-center gap-2">
          <el-icon class="text-primary text-xl"><Clock /></el-icon>
          <span class="font-bold">{{ $t('estimatedPickup') }}:</span>
          <span>{{ estimatedPickupTime }}</span>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="flex justify-end gap-4">
        <el-button size="large" @click="dialogVisible = false">
          {{ $t('cancel') }}
        </el-button>
        <KioskButton
          variant="primary"
          :disabled="!canSubmit"
          @click="handlePreOrder"
        >
          {{ $t('preOrderNow') }}
        </KioskButton>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { Clock } from '@element-plus/icons-vue'
import type { CartItem, PreOrderPeriod } from '~/types'

interface Props {
  modelValue: boolean
  items: CartItem[]
}

const props = defineProps<Props>()
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  preOrdered: []
}>()

const { t } = useI18n()
const preOrderStore = usePreOrder()

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const selectedDate = ref<string>('')
const selectedPeriod = ref<PreOrderPeriod>('midday')

const disabledDate = (time: Date) => {
  return time.getTime() < Date.now() - 86400000
}

const canSubmit = computed(() => {
  return props.items.length > 0 && selectedDate.value && selectedPeriod.value
})

const estimatedPickupTime = computed(() => {
  if (!selectedDate.value || !selectedPeriod.value) return null

  const date = new Date(selectedDate.value)
  const periodMap: Record<PreOrderPeriod, string> = {
    morning: '10:30',
    midday: '12:00',
    afternoon: '13:30'
  }

  const [hours, minutes] = periodMap[selectedPeriod.value].split(':')
  date.setHours(parseInt(hours), parseInt(minutes), 0, 0)

  return date.toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
})

function handlePreOrder() {
  if (!canSubmit.value) return

  const date = new Date(selectedDate.value)
  preOrderStore.addPreOrder(props.items, date, selectedPeriod.value)

  ElMessage.success(t('preOrderSuccess'))
  emit('preOrdered')
  dialogVisible.value = false

  selectedDate.value = ''
  selectedPeriod.value = 'midday'
}

watch(() => props.modelValue, (val) => {
  if (val) {
    selectedDate.value = ''
    selectedPeriod.value = 'midday'
  }
})
</script>
