<template>
  <KioskLayout>
    <div class="kiosk-container py-8 max-w-3xl mx-auto space-y-6">
      <h1 class="text-4xl font-bold text-primary mb-8">{{ $t('account') }}</h1>

      <div v-if="userStore.currentUser" class="space-y-6">
        <!-- Profile Card -->
        <el-card shadow="always">
          <div class="flex items-center gap-6">
            <el-avatar
              :src="userStore.currentUser.photo"
              :size="96"
              class="bg-muted"
            >
              <el-icon><UserFilled /></el-icon>
            </el-avatar>
            <div>
              <h2 class="text-3xl font-bold">{{ userStore.currentUser.name }}</h2>
              <p class="text-xl text-text/70">{{ userStore.currentUser.grade }}</p>
              <p class="text-lg">{{ userStore.currentUser.email }}</p>
            </div>
          </div>
        </el-card>

        <!-- Balance Card -->
        <el-card shadow="always">
          <template #header>
            <h3 class="text-2xl font-bold">{{ $t('balance') }}</h3>
          </template>
          
          <el-statistic
            :value="userStore.balance"
            :precision="0"
            class="balance-display"
            :value-style="{
              color: userStore.isLowBalance ? '#f56c6c' : '#409eff',
              fontSize: '3rem',
              fontWeight: '700'
            }"
          >
            <template #prefix>
              <span class="text-2xl mr-2">{{ symbol }}</span>
            </template>
          </el-statistic>
          
          <el-alert
            v-if="userStore.isLowBalance"
            :title="$t('lowBalanceRecharge')"
            type="error"
            :closable="false"
            class="mt-4"
          />
        </el-card>

        <!-- Recent Transactions -->
        <el-card shadow="always">
          <template #header>
            <h3 class="text-2xl font-bold">{{ $t('recentOrders') }}</h3>
          </template>
          
          <el-timeline v-if="userStore.recentTransactions.length > 0">
            <el-timeline-item
              v-for="tx in userStore.recentTransactions.slice(0, 10)"
              :key="tx.id"
              :type="tx.type === 'purchase' ? 'danger' : 'success'"
              :icon="tx.type === 'purchase' ? RemoveFilled : CirclePlusFilled"
            >
              <div class="flex justify-between items-center">
                <div>
                  <p class="font-bold">{{ tx.type === 'purchase' ? $t('purchase') : $t('recharge') }}</p>
                  <p class="text-sm text-text/60">{{ new Date(tx.createdAt).toLocaleDateString() }}</p>
                </div>
                <span
                  class="text-lg font-bold"
                  :class="tx.type === 'purchase' ? 'text-danger' : 'text-success'"
                >
                  {{ tx.type === 'purchase' ? '-' : '+' }}{{ symbol }} {{ tx.amount.toLocaleString() }}
                </span>
              </div>
            </el-timeline-item>
          </el-timeline>
          
          <el-empty v-else :description="$t('noProductsFound')" />
        </el-card>

        <!-- Frequently Purchased -->
        <el-card v-if="frequentProducts.length > 0" shadow="always">
          <template #header>
            <h3 class="text-2xl font-bold">{{ $t('frequentItems') }}</h3>
          </template>
          
          <div class="grid grid-cols-2 gap-4">
            <div
              v-for="product in frequentProducts"
              :key="product.id"
              class="flex items-center gap-3 bg-surface rounded-xl p-3"
            >
              <img :src="product.image" :alt="product.name" class="w-16 h-16 rounded-lg object-cover" />
              <div class="flex-1 min-w-0">
                <p class="font-bold truncate">{{ product.name }}</p>
                <PriceTag :price="product.price" size="sm" />
              </div>
            </div>
          </div>
        </el-card>

        <!-- Settings -->
        <el-card shadow="always">
          <template #header>
            <h3 class="text-2xl font-bold">{{ $t('accessibility') }}</h3>
          </template>
          
          <div class="space-y-6">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <el-icon :size="24"><Sunny v-if="uiStore.theme === 'dark'" /><Moon v-else /></el-icon>
                <span class="text-lg font-medium">{{ uiStore.theme === 'dark' ? $t('lightMode') : $t('darkMode') }}</span>
              </div>
              <el-switch
                v-model="isDarkMode"
                size="large"
                @change="uiStore.toggleTheme"
              />
            </div>

            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <el-icon :size="24"><View /></el-icon>
                <span class="text-lg font-medium">{{ $t('highContrast') }}</span>
              </div>
              <el-switch
                v-model="uiStore.highContrast"
                size="large"
                @change="uiStore.toggleHighContrast"
              />
            </div>

            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <el-icon :size="24"><ZoomIn /></el-icon>
                <span class="text-lg font-medium">{{ $t('largeText') }}</span>
              </div>
              <el-switch
                v-model="uiStore.largeText"
                size="large"
                @change="uiStore.toggleLargeText"
              />
            </div>

            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <el-icon :size="24"><Microphone /></el-icon>
                <span class="text-lg font-medium">{{ $t('voiceFeedback') }}</span>
              </div>
              <el-switch
                v-model="voiceFeedback"
                size="large"
              />
            </div>

            <!-- Daily Calorie Goal -->
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <el-icon :size="24"><Food /></el-icon>
                <span class="text-lg font-medium">{{ $t('dailyCalorieGoal') }}</span>
              </div>
              <el-input-number
                v-model="calorieGoal"
                :min="1000"
                :max="5000"
                :step="100"
                size="large"
                @change="updateCalorieGoal"
              />
            </div>

            <!-- Language Selector -->
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <el-icon :size="24"><ChatLineRound /></el-icon>
                <span class="text-lg font-medium">{{ $t('language') }}</span>
              </div>
              <div class="flex gap-2">
                <LanguageOption
                  v-for="locale in locales"
                  :key="locale.code"
                  :code="locale.code"
                  :name="locale.name"
                  :flag="locale.flag"
                  :active="currentLocale === locale.code"
                  @select="changeLang(locale.code)"
                />
              </div>
            </div>
          </div>
        </el-card>

        <!-- Update PIN -->
        <KioskButton variant="secondary" class="w-full !text-xl !py-5" @click="showPinDialog = true">
          <el-icon class="mr-2"><Lock /></el-icon>
          {{ $t('updatePin') }}
        </KioskButton>

        <!-- Logout -->
        <KioskButton variant="danger" class="w-full !text-xl !py-5" @click="logout">
          <el-icon class="mr-2"><SwitchButton /></el-icon>
          {{ $t('logout') }}
        </KioskButton>
      </div>
    </div>

    <!-- PIN Update Dialog -->
    <el-dialog
      v-model="showPinDialog"
      :title="$t('updatePin')"
      width="500px"
      align-center
      :close-on-click-modal="false"
    >
      <div class="space-y-6">
        <!-- Step 1: Current PIN -->
        <div v-if="pinStep === 1">
          <p class="text-lg mb-4">{{ $t('enterCurrentPin') }}</p>
          <div class="grid grid-cols-3 gap-3 mb-4">
            <el-button
              v-for="num in ['1','2','3','4','5','6','7','8','9']"
              :key="num"
              size="large"
              class="h-16 text-2xl"
              @click="appendCurrentPin(num)"
            >
              {{ num }}
            </el-button>
            <el-button size="large" class="h-16 text-xl" @click="clearCurrentPin">C</el-button>
            <el-button size="large" class="h-16 text-2xl" @click="appendCurrentPin('0')">0</el-button>
            <el-button size="large" class="h-16 text-xl" @click="removeCurrentPinDigit">⌫</el-button>
          </div>
          <div class="flex justify-center gap-2 mb-4">
            <div
              v-for="i in 6"
              :key="i"
              class="w-3 h-3 rounded-full border-2"
              :class="currentPin.length >= i ? 'bg-primary border-primary' : 'border-gray-300'"
            />
          </div>
          <el-button type="primary" size="large" class="w-full" :disabled="currentPin.length < 4" @click="verifyCurrentPin">
            {{ $t('verify') }}
          </el-button>
        </div>

        <!-- Step 2: New PIN -->
        <div v-else-if="pinStep === 2">
          <p class="text-lg mb-4">{{ $t('enterNewPin') }}</p>
          <div class="grid grid-cols-3 gap-3 mb-4">
            <el-button
              v-for="num in ['1','2','3','4','5','6','7','8','9']"
              :key="num"
              size="large"
              class="h-16 text-2xl"
              @click="appendNewPin(num)"
            >
              {{ num }}
            </el-button>
            <el-button size="large" class="h-16 text-xl" @click="clearNewPin">C</el-button>
            <el-button size="large" class="h-16 text-2xl" @click="appendNewPin('0')">0</el-button>
            <el-button size="large" class="h-16 text-xl" @click="removeNewPinDigit">⌫</el-button>
          </div>
          <div class="flex justify-center gap-2 mb-4">
            <div
              v-for="i in 6"
              :key="i"
              class="w-3 h-3 rounded-full border-2"
              :class="newPin.length >= i ? 'bg-primary border-primary' : 'border-gray-300'"
            />
          </div>
          <el-button type="primary" size="large" class="w-full" :disabled="newPin.length < 4" @click="pinStep = 3">
            {{ $t('continue') }}
          </el-button>
        </div>

        <!-- Step 3: Confirm New PIN -->
        <div v-else-if="pinStep === 3">
          <p class="text-lg mb-4">{{ $t('confirmNewPin') }}</p>
          <div class="grid grid-cols-3 gap-3 mb-4">
            <el-button
              v-for="num in ['1','2','3','4','5','6','7','8','9']"
              :key="num"
              size="large"
              class="h-16 text-2xl"
              @click="appendConfirmPin(num)"
            >
              {{ num }}
            </el-button>
            <el-button size="large" class="h-16 text-xl" @click="clearConfirmPin">C</el-button>
            <el-button size="large" class="h-16 text-2xl" @click="appendConfirmPin('0')">0</el-button>
            <el-button size="large" class="h-16 text-xl" @click="removeConfirmPinDigit">⌫</el-button>
          </div>
          <div class="flex justify-center gap-2 mb-4">
            <div
              v-for="i in 6"
              :key="i"
              class="w-3 h-3 rounded-full border-2"
              :class="confirmPin.length >= i ? 'bg-primary border-primary' : 'border-gray-300'"
            />
          </div>
          <el-button type="primary" size="large" class="w-full" :disabled="confirmPin.length < 4" @click="submitPinUpdate">
            {{ $t('update') }}
          </el-button>
        </div>

        <!-- Success -->
        <div v-else-if="pinStep === 4" class="text-center py-8">
          <el-icon :size="64" class="text-success mb-4"><CircleCheckFilled /></el-icon>
          <p class="text-2xl font-bold">{{ $t('pinUpdated') }}</p>
        </div>
      </div>
    </el-dialog>
  </KioskLayout>
</template>

<script setup lang="ts">
import {
  UserFilled, RemoveFilled, CirclePlusFilled, Sunny, Moon,
  View, ZoomIn, Microphone, ChatLineRound, SwitchButton, Lock, CircleCheckFilled, Food
} from '@element-plus/icons-vue'
import LanguageOption from '~/components/molecules/LanguageOption.vue'
import KioskLayout from '~/components/templates/KioskLayout.vue'
import type { Product } from '~/types'

interface LocaleInfo {
  code: string
  name: string
  flag: string
}

definePageMeta({ middleware: 'auth', title: 'account' })

const userStore = useUserStore()
const productStore = useProductStore()
const uiStore = useUiStore()
const authStore = useAuthStore()
const router = useRouter()
const { locale: currentLocale, setLocale } = useI18n()
const { symbol } = useCurrency()

const voiceFeedback = ref(false)
const isDarkMode = ref(uiStore.theme === 'dark')
const showPinDialog = ref(false)
const calorieTracker = useCalorieTracker()
const calorieGoal = ref(calorieTracker.dailyCalorieGoal.value)
const pinStep = ref(1)
const currentPin = ref('')
const newPin = ref('')
const confirmPin = ref('')

function appendCurrentPin(digit: string) {
  if (currentPin.value.length < 6) currentPin.value += digit
}

function removeCurrentPinDigit() {
  currentPin.value = currentPin.value.slice(0, -1)
}

function clearCurrentPin() {
  currentPin.value = ''
}

async function verifyCurrentPin() {
  const valid = await authStore.verifyPin(currentPin.value)
  if (valid) {
    pinStep.value = 2
  } else {
    uiStore.showToast('invalidPin', 'error')
    currentPin.value = ''
  }
}

function appendNewPin(digit: string) {
  if (newPin.value.length < 6) newPin.value += digit
}

function removeNewPinDigit() {
  newPin.value = newPin.value.slice(0, -1)
}

function clearNewPin() {
  newPin.value = ''
}

function appendConfirmPin(digit: string) {
  if (confirmPin.value.length < 6) confirmPin.value += digit
}

function removeConfirmPinDigit() {
  confirmPin.value = confirmPin.value.slice(0, -1)
}

function clearConfirmPin() {
  confirmPin.value = ''
}

async function submitPinUpdate() {
  if (newPin.value !== confirmPin.value) {
    uiStore.showToast('pinMismatch', 'error')
    confirmPin.value = ''
    return
  }
  const success = await authStore.updatePin(currentPin.value, newPin.value)
  if (success) {
    pinStep.value = 4
    setTimeout(() => {
      showPinDialog.value = false
      pinStep.value = 1
      currentPin.value = ''
      newPin.value = ''
      confirmPin.value = ''
    }, 2000)
  } else {
    uiStore.showToast('pinUpdateFailed', 'error')
  }
}

watch(showPinDialog, (val) => {
  if (!val) {
    pinStep.value = 1
    currentPin.value = ''
    newPin.value = ''
    confirmPin.value = ''
  }
})

const locales: LocaleInfo[] = [
  { code: 'en', name: 'English', flag: 'us' },
  { code: 'es', name: 'Español', flag: 've' },
  { code: 'zh', name: '中文', flag: 'cn' },
  { code: 'fr', name: 'Français', flag: 'fr' }
]

const frequentProducts = computed(() =>
  userStore.frequentItems
    .map(id => productStore.products.find(p => p.id === id))
    .filter((p): p is Product => !!p)
    .slice(0, 4)
)

async function changeLang(lang: string) {
  await setLocale(lang)
}

function updateCalorieGoal(val: number | undefined) {
  if (val) {
    calorieTracker.setDailyGoal(val)
  }
}

function logout() {
  authStore.logout()
  router.push('/')
}

watch(() => uiStore.theme, (val) => {
  isDarkMode.value = val === 'dark'
})
</script>

<style scoped>
.balance-display :deep(.el-statistic__number) {
  color: inherit;
}
</style>
