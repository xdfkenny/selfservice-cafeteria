<template>
  <div class="account-page" @click="kioskStore.heartbeat()">
    <header class="account-header no-print">
      <button class="account-back" @click="router.push('/menu')">
        <el-icon :size="24"><ArrowLeft /></el-icon>
        <span>{{ t('common.back') }}</span>
      </button>
      <h1 class="account-heading">{{ t('account.title') }}</h1>
      <NuxtLink to="/menu" class="account-menu-link">
        <el-button size="large" round>{{ t('nav.menu') }}</el-button>
      </NuxtLink>
    </header>

    <div class="account-loading" v-if="loading">
      <el-skeleton :rows="6" animated />
    </div>

    <template v-else-if="userStore.profile">
      <div class="account-content">
        <section class="account-section">
          <div class="balance-card" :class="`balance--${userStore.balanceStatus}`" ref="balanceCardRef">
            <div class="balance-header">
              <el-avatar :size="64" :src="userStore.profile.photo" />
              <div class="balance-user-info">
                <h2 class="balance-user-name">{{ userStore.profile.name }}</h2>
                <p class="balance-user-grade">{{ userStore.profile.grade }}</p>
              </div>
            </div>
            <div class="balance-body">
              <span class="balance-label">{{ t('account.balance') }}</span>
              <span class="balance-amount" ref="balanceAmountRef">{{ formatCurrency(animatedBalance) }}</span>
              <div class="balance-indicator" v-if="userStore.balanceStatus !== 'healthy'">
                <el-tag :type="userStore.balanceStatus === 'critical' ? 'danger' : 'warning'" size="large" effect="dark">
                  {{ userStore.balanceStatus === 'critical' ? t('account.criticalBalance') : t('account.lowBalance') }}
                </el-tag>
              </div>
            </div>
          </div>
        </section>

        <section class="account-section">
          <h3 class="section-title">{{ t('account.history') }}</h3>
          <div class="transactions-list" v-if="userStore.transactions.length > 0">
            <TransactionItem
              v-for="tx in recentTransactions"
              :key="tx.id"
              :transaction="tx"
            />
          </div>
          <div v-else class="section-empty">
            <p>{{ t('account.noHistory') }}</p>
          </div>
        </section>

        <section class="account-section">
          <h3 class="section-title">{{ t('account.favorites') }}</h3>
          <div class="favorites-scroll" v-if="favoriteProducts.length > 0">
            <div
              v-for="product in favoriteProducts"
              :key="product.id"
              class="favorite-chip"
              @click="addToCartAndGo(product)"
            >
              <NuxtImg
                :src="product.image"
                :alt="product.name.en"
                width="48"
                height="48"
                fit="cover"
                class="favorite-img"
              />
              <span class="favorite-name">{{ product.name.en }}</span>
              <span class="favorite-price">{{ formatCurrency(product.price) }}</span>
            </div>
          </div>
          <div v-else class="section-empty">
            <p>{{ t('account.noFavorites') }}</p>
          </div>
        </section>

        <section class="account-section">
          <h3 class="section-title">{{ t('account.settings') }}</h3>
          <div class="settings-list">
            <div class="setting-row">
              <span class="setting-label">{{ t('accessibility.highContrast') }}</span>
              <el-switch :model-value="uiStore.isHighContrast" @change="uiStore.toggleHighContrast" size="large" />
            </div>
            <div class="setting-row">
              <span class="setting-label">{{ t('accessibility.largeText') }}</span>
              <el-switch :model-value="uiStore.isLargeText" @change="uiStore.toggleLargeText" size="large" />
            </div>
            <div class="setting-row">
              <span class="setting-label">{{ t('account.language') }}</span>
              <el-select :model-value="uiStore.activeLanguage" @change="onLanguageChange" size="large">
                <el-option
                  v-for="lang in SUPPORTED_LANGUAGES"
                  :key="lang.code"
                  :label="lang.nativeName"
                  :value="lang.code"
                />
              </el-select>
            </div>
            <div class="setting-row">
              <span class="setting-label">{{ t('account.updatePin') }}</span>
              <el-button size="large" @click="showPinDialog = true">
                {{ t('account.updatePin') }}
              </el-button>
            </div>
          </div>
        </section>
      </div>
    </template>

    <el-dialog v-model="showPinDialog" :title="t('account.updatePin')" width="400px" top="20vh">
      <div class="pin-dialog-content">
        <KioskInput
          v-model="currentPin"
          :placeholder="t('auth.pin.enterPin', { length: 6 })"
          type="password"
          maxlength="6"
        />
        <KioskInput
          v-model="newPin"
          placeholder="New PIN"
          type="password"
          maxlength="6"
        />
        <KioskInput
          v-model="confirmPin"
          placeholder="Confirm PIN"
          type="password"
          maxlength="6"
        />
        <p v-if="pinError" class="pin-error">{{ pinError }}</p>
      </div>
      <template #footer>
        <el-button size="large" @click="showPinDialog = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" size="large" :disabled="!canUpdatePin" @click="updatePin">
          {{ t('common.save') }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ArrowLeft } from '@element-plus/icons-vue'
import { useAuthStore } from '~/stores/auth.store'
import { useUserStore } from '~/stores/user.store'
import { useCartStore } from '~/stores/cart.store'
import { useProductStore } from '~/stores/product.store'
import { useUiStore } from '~/stores/ui.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { SUPPORTED_LANGUAGES } from 'shared/constants/index'
import type { Product } from 'shared/types/index'
import { formatCurrency } from '~/utils/formatCurrency'
import { useCookie, useI18n, useNuxtApp, useRouter, definePageMeta } from '#imports'

definePageMeta({
  middleware: 'auth',
})

const router = useRouter()
const authStore = useAuthStore()
const userStore = useUserStore()
const cartStore = useCartStore()
const productStore = useProductStore()
const uiStore = useUiStore()
const kioskStore = useKioskStore()
const { $i18n } = useNuxtApp()
const { t } = useI18n()
const languageCookie = useCookie<string>('kiosk-lang')
const i18n = $i18n as {
  locale: { value: string }
  setLocale?: (locale: string) => Promise<void> | void
}

const loading = ref(true)
const animatedBalance = ref(0)
const balanceAmountRef = ref<HTMLElement | null>(null)
const balanceCardRef = ref<HTMLElement | null>(null)

const showPinDialog = ref(false)
const currentPin = ref('')
const newPin = ref('')
const confirmPin = ref('')
const pinError = ref('')

const recentTransactions = computed(() => userStore.transactions.slice(0, 10))

const favoriteProducts = computed(() => {
  if (productStore.products.length === 0 || userStore.favorites.length === 0) return []
  return productStore.products.filter(p => userStore.favorites.includes(p.id))
})

const canUpdatePin = computed(() => {
  return currentPin.value.length >= 4 && newPin.value.length >= 4 && newPin.value === confirmPin.value
})

async function onLanguageChange(code: string) {
  if (i18n.setLocale) {
    await i18n.setLocale(code)
  } else {
    i18n.locale.value = code
  }
  uiStore.setLanguage(code)
  languageCookie.value = code
}

function addToCartAndGo(product: Product) {
  cartStore.addItem(product, 'regular')
  router.push('/menu')
}

async function updatePin() {
  pinError.value = ''
  if (newPin.value.length < 4 || newPin.value.length > 6) {
    pinError.value = 'PIN must be 4-6 digits'
    return
  }
  if (newPin.value !== confirmPin.value) {
    pinError.value = 'PINs do not match'
    return
  }
  try {
    await userStore.updatePin(currentPin.value, newPin.value)
    showPinDialog.value = false
    currentPin.value = ''
    newPin.value = ''
    confirmPin.value = ''
  } catch {
    pinError.value = 'Failed to update PIN'
  }
}

function animateBalance() {
  const target = userStore.balance
  const duration = 800
  const start = performance.now()
  function frame(now: number) {
    const elapsed = now - start
    const progress = Math.min(elapsed / duration, 1)
    const eased = 1 - Math.pow(1 - progress, 3)
    animatedBalance.value = Math.round(target * eased)
    if (progress < 1) {
      requestAnimationFrame(frame)
    }
  }
  requestAnimationFrame(frame)
}

onMounted(async () => {
  const userId = authStore.currentUser?.id
  if (!userId) {
    router.push('/auth')
    return
  }
  try {
    await Promise.all([
      userStore.fetchProfile(userId),
      userStore.fetchBalance(userId),
      userStore.fetchHistory(userId, 10),
      productStore.fetchProducts(),
    ])
    animateBalance()
  } catch {
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.account-page {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background: #f7fafc;
}
.account-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 24px;
  background: #fff;
  border-bottom: 1px solid #e2e8f0;
  flex-shrink: 0;
}
.account-back {
  display: flex;
  align-items: center;
  gap: 8px;
  border: none;
  background: transparent;
  color: #4a5568;
  font-size: 1rem;
  cursor: pointer;
  padding: 8px 12px;
  border-radius: 8px;
}
.account-back:hover { background: #f7fafc; }
.account-heading {
  font-size: 1.25rem;
  font-weight: 700;
  color: #2d3748;
  margin: 0;
}
.account-menu-link {
  text-decoration: none;
}
.account-loading {
  padding: 40px;
}
.account-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  max-width: 600px;
  margin: 0 auto;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding-bottom: 40px;
}
.account-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.section-title {
  font-size: 1.05rem;
  font-weight: 700;
  color: #2d3748;
  margin: 0;
}
.section-empty {
  text-align: center;
  padding: 24px;
  background: #fff;
  border-radius: 12px;
}
.section-empty p {
  color: #a0aec0;
  font-size: 0.95rem;
  margin: 0;
}
.balance-card {
  background: #fff;
  border-radius: 20px;
  padding: 24px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06);
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.balance-card.balance--healthy { border-left: 6px solid #48bb78; }
.balance-card.balance--warning { border-left: 6px solid #ed8936; }
.balance-card.balance--critical { border-left: 6px solid #e53e3e; }
.balance-header {
  display: flex;
  align-items: center;
  gap: 16px;
}
.balance-user-info {
  display: flex;
  flex-direction: column;
}
.balance-user-name {
  font-size: 1.3rem;
  font-weight: 700;
  color: #2d3748;
  margin: 0;
}
.balance-user-grade {
  font-size: 0.9rem;
  color: #718096;
  margin: 0;
}
.balance-body {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding-top: 8px;
}
.balance-label {
  font-size: 0.85rem;
  color: #718096;
  font-weight: 500;
}
.balance-amount {
  font-size: 2.5rem;
  font-weight: 800;
  color: #1a365d;
  font-variant-numeric: tabular-nums;
}
.balance-indicator {
  margin-top: 4px;
}
.transactions-list {
  background: #fff;
  border-radius: 12px;
  padding: 0 16px;
}
.favorites-scroll {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  padding: 8px 0;
  scrollbar-width: none;
}
.favorites-scroll::-webkit-scrollbar { display: none; }
.favorite-chip {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 12px;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
  cursor: pointer;
  transition: transform 0.15s;
  min-width: 100px;
}
.favorite-chip:active { transform: scale(0.95); }
.favorite-img {
  border-radius: 12px;
  object-fit: cover;
}
.favorite-name {
  font-size: 0.8rem;
  font-weight: 600;
  color: #2d3748;
  text-align: center;
  line-height: 1.2;
}
.favorite-price {
  font-size: 0.85rem;
  font-weight: 700;
  color: #1a365d;
}
.settings-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: #fff;
  border-radius: 12px;
  padding: 16px;
}
.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0;
}
.setting-label {
  font-size: 0.95rem;
  font-weight: 600;
  color: #4a5568;
}
.pin-dialog-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.pin-error {
  color: #e53e3e;
  font-size: 0.85rem;
  margin: 0;
}
</style>
