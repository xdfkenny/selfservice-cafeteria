<template>
  <KioskLayout>
    <div class="kiosk-container py-8 max-w-2xl mx-auto">
      <!-- Rating Section (shown above receipt) -->
      <el-card v-if="!ratingSubmitted" shadow="always" class="mb-6">
        <template #header>
          <h2 class="text-2xl font-bold">{{ $t('rateExperience') }}</h2>
        </template>
        
        <div class="text-center mb-4">
          <el-rate
            v-model="rating"
            :max="5"
            size="large"
            :colors="['#99A9BF', '#F7BA2A', '#FF9900']"
            class="text-4xl"
          />
        </div>

        <el-input
          v-model="feedback"
          type="textarea"
          :rows="3"
          :placeholder="$t('optionalFeedback')"
          size="large"
          class="mb-4"
        />

        <div class="flex gap-4">
          <KioskButton variant="primary" class="flex-1" @click="submitRating">
            {{ $t('submit') }}
          </KioskButton>

          <KioskButton variant="ghost" class="flex-1" @click="skipRating">
            {{ $t('skip') }}
          </KioskButton>
        </div>
      </el-card>

      <!-- Receipt View -->
      <ReceiptView
        v-if="order"
        :order="order"
        @close="finish"
      />

      <!-- Done Button -->
      <div class="mt-6 text-center">
        <KioskButton variant="primary" class="!text-lg !py-5 !px-12" @click="finish">
          <el-icon class="mr-2"><CircleCheckFilled /></el-icon>
          {{ $t('done') }}
        </KioskButton>
      </div>
    </div>
  </KioskLayout>
</template>

<script setup lang="ts">
import { CircleCheckFilled } from '@element-plus/icons-vue'
import ReceiptView from '~/components/organisms/ReceiptView.vue'
import KioskLayout from '~/components/templates/KioskLayout.vue'

definePageMeta({ middleware: 'auth', title: 'orderConfirmed' })

const route = useRoute()
const router = useRouter()
const orderStore = useOrderStore()
const authStore = useAuthStore()

const order = computed(() =>
  orderStore.orders.find(o => o.id === route.params.id)
)

const rating = ref(0)
const feedback = ref('')
const ratingSubmitted = ref(false)

function submitRating() {
  if (order.value) {
    orderStore.rateOrder(order.value.id, rating.value, feedback.value)
  }
  ratingSubmitted.value = true
}

function skipRating() {
  ratingSubmitted.value = true
}

function finish() {
  authStore.logout()
  router.push('/')
}
</script>
